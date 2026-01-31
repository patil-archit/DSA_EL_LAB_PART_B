import heapq
import time
import math
import hashlib
import json
import os
from collections import defaultdict, deque
from typing import List, Dict, Set, Optional, Tuple
from pydantic import BaseModel
from datetime import datetime, timedelta
import zlib
import threading
import secrets
import hashlib

import firebase_admin
from firebase_admin import credentials, firestore

from encryption import EncryptionManager
from similarity_engine import SimilarityEngine
from strength_engine import StrengthEngine, Normalizer

# --- Data Models ---
class PasswordEntry(BaseModel):
    service: str
    username: str
    encrypted_password: str
    created_at: float
    expiry_at: float
    strength_score: float
    reuse_count: int
    status: str = "Active" # Active, Expiring Soon, Expired

class AnalysisResult(BaseModel):
    service: str
    entropy: float
    crack_time_seconds: float
    crack_time_display: str
    strength_desc: str
    is_reused: bool
    breach_impact_services: List[str]

class SecuritySetupRequest(BaseModel):
    questions: List[Dict[str, str]] # [{"id": "q1", "question": "...", "answer": "..."}]

class VerifyKeyRequest(BaseModel):
    key: str

class RecoverKeyRequest(BaseModel):
    answers: List[Dict[str, str]] # [{"id": "q1", "answer": "..."}]

# --- Algorithms & Data Structures ---

class PasswordVault:
    def __init__(self):
        self.encryption = EncryptionManager()
        self.similarity_engine = SimilarityEngine()
        self.strength_engine = StrengthEngine()
        self.lock = threading.RLock()
        
        # Initialize Firebase
        # We expect serviceAccountKey.json in the same directory
        cred_path = "serviceAccountKey.json"
        
        try:
            if not len(firebase_admin._apps):
                if os.path.exists(cred_path):
                    cred = credentials.Certificate(cred_path)
                    firebase_admin.initialize_app(cred)
                    self.db = firestore.client()
                    print("✅ Firebase Firestore Connected.")
                else:
                    print("⚠️ WARNING: serviceAccountKey.json not found. Database operations will fail.")
                    self.db = None
            else:
                 self.db = firestore.client()
        except Exception as e:
            print(f"❌ Firebase Init Error: {e}")
            self.db = None

        # These are now transient, populated per-request
        self.vault: Dict[str, PasswordEntry] = {}
        self.reuse_map: Dict[str, Set[str]] = defaultdict(set)
        self.username_map: Dict[str, Set[str]] = defaultdict(set)
        self.expiry_heap: List[Tuple[float, str]] = []
        self.breach_graph: Dict[str, Set[str]] = defaultdict(set)
        
        # Security Context
        self.master_key_hash: Optional[str] = None
        self.encrypted_master_key: Optional[str] = None # For recovery
        self.security_questions: List[Dict] = []

    def get_all_passwords(self, user_id: str) -> List[Dict]:
        """Thread-safe retrieval of all passwords summary."""
        with self.lock:
            self._load_context(user_id)
            return [
                {
                    "service": p.service, 
                    "username": p.username,
                    "strength_score": p.strength_score,
                    "reuse_count": p.reuse_count,
                    "status": p.status
                } 
                for p in self.vault.values()
            ]

    def get_dashboard_metrics(self, user_id: str) -> Dict:
        """Thread-safe retrieval of dashboard stats."""
        with self.lock:
            self.check_and_update_expiries(user_id) # This loads context internally
            
            # Since check_and_update_expiries loads context, we can read self.vault
            # BUT check_and_update_expiries relies on _load_context which wipes self.vault.
            # We must ensure we are consistent. 
            # Ideally verify check_and_update_expiries holds the lock? yes RLock handles recursion.
            
            upcoming = self.get_upcoming_expiries(user_id) # also loads context? 
            # This is inefficient (multiple loads).
            # Better: Load once.
            
            # Refactored optimized approach:
            self._load_context(user_id)
            self.check_and_update_expiries(user_id) # Will reload, but okay for now.
            # Actually, check_and_update_expiries reloads. Then get_upcoming reloads.
            # We should probably pass existing data if we could, but for safety let's just let them reload or rely on the lock to prevent corruption.
            
            upcoming = self.get_upcoming_expiries(user_id)
            
            # Now we need current vault state to count.
            # Ensure we have fresh data.
            self._load_context(user_id) 

            total_passwords = len(self.vault)
            reused_passwords = sum(1 for p in self.vault.values() if p.reuse_count > 1)
            weak_passwords = sum(1 for p in self.vault.values() if p.strength_score < 50)
            expiring_count = sum(1 for p in self.vault.values() if p.status in ["Expiring Soon", "Expired"])
            
            return {
                "total_passwords": total_passwords,
                "reused_count": reused_passwords,
                "weak_count": weak_passwords,
                "expiring_count": expiring_count,
                "upcoming_expiries": upcoming
            }
            
    def get_heap_data(self, user_id: str) -> List[Dict]:
        with self.lock:
            self._load_context(user_id)
            return [
                {"timestamp": item[0], "service": item[1]} 
                for item in self.expiry_heap
            ] 
            
    def get_vault_count(self, user_id: str) -> int:
        with self.lock:
            self._load_context(user_id)
            return len(self.vault)

    def get_security_status(self, user_id: str) -> Dict:
        with self.lock:
            self._load_context(user_id)
            return {
                "has_master_key": self.master_key_hash is not None,
                "recovery_configured": len(self.security_questions) > 0
            }

    def setup_master_key(self, user_id: str, questions: List[Dict]) -> Dict:
        """Generates a new Master Key and sets up recovery."""
        with self.lock:
            self._load_context(user_id)
            
            if self.master_key_hash:
                raise ValueError("Master Key already set up.")

            # Generate random key
            master_key = f"MK-{secrets.token_hex(2).upper()}-{secrets.token_hex(2).upper()}"
            
            # Hash it for verification
            self.master_key_hash = hashlib.sha256(master_key.encode()).hexdigest()
            
            # Process Questions & Encrypt Master Key for Recovery
            # We use the answers to derive a key to encrypt the master_key.
            # Simple implementation: Concat answers -> SHA256 -> Use as key for encryption.
            # actually we can just store the questions plain, and hash the answers.
            # But we need to RECOVER the key. So we need reversible encryption of the key USING the answers.
            
            # Combine answers into a single string
            combined_answers = "".join([q['answer'].lower().strip() for q in questions])
            recovery_key = hashlib.sha256(combined_answers.encode()).hexdigest()
            
            # Encrypt the master key properly using the derived key
            # Re-using EncryptionManager but with a custom key is hard since it uses a fixed logic.
            # Let's simple XOR or basic encryption since this is a lab.
            # ACTUALLY BETTER: We just use fernet logic if possible, or just standard encryption.
            # Let's use EncryptionManager's instance but passed with a key? No, it's hardcoded.
            # Let's just create a new Fernet instance dynamically.
            from cryptography.fernet import Fernet
            import base64
            
            # Derive 32-byte key url-safe base64 for Fernet
            key_bytes = hashlib.sha256(combined_answers.encode()).digest()
            fernet_key = base64.urlsafe_b64encode(key_bytes)
            f = Fernet(fernet_key)
            
            self.encrypted_master_key = f.encrypt(master_key.encode()).decode()
            
            self.security_questions = [{"id": q['id'], "question": q['question']} for q in questions] # Don't store answers
            
            self._save_context(user_id)
            return {"master_key": master_key}

    def verify_master_key(self, user_id: str, key: str) -> bool:
        with self.lock:
            self._load_context(user_id)
            if not self.master_key_hash: return False
            
            input_hash = hashlib.sha256(key.strip().encode()).hexdigest()
            return input_hash == self.master_key_hash

    def recover_master_key(self, user_id: str, answers: List[Dict]) -> Optional[str]:
        with self.lock:
            self._load_context(user_id)
            if not self.encrypted_master_key: return None
            
            # Sort answers by ID to ensure order matches setup? 
            # We assume frontend sends them in same order or we match by ID.
            # Let's assume order matches for now or reconstruct based on stored questions order.
            
            # Map submitted answers
            ans_map = {a['id']: a['answer'] for a in answers}
            
            ordered_answers = []
            for q in self.security_questions:
                if q['id'] not in ans_map: return None # Missing answer
                ordered_answers.append(ans_map[q['id']].lower().strip())
                
            combined = "".join(ordered_answers)
            
            # Decrypt
            try:
                from cryptography.fernet import Fernet
                import base64
                key_bytes = hashlib.sha256(combined.encode()).digest()
                fernet_key = base64.urlsafe_b64encode(key_bytes)
                f = Fernet(fernet_key)
                
                decrypted = f.decrypt(self.encrypted_master_key.encode()).decode()
                return decrypted
            except Exception as e:
                print(f"Recovery failed: {e}")
                return None

    def _load_context(self, user_id: str):
        """
        Loads the vault for a specific user from Firestore and rebuilds indices.
        This enables Multi-Tenancy.
        """
        self.vault.clear()
        self.reuse_map.clear()
        self.username_map.clear()
        self.expiry_heap.clear()
        self.breach_graph.clear()
        self.master_key_hash = None
        self.encrypted_master_key = None
        self.security_questions = []
        
        if not self.db:
            print("DB not initialized.")
            return

        try:
            doc_ref = self.db.collection('vaults').document(user_id)
            doc = doc_ref.get()
            
            data = []
            if doc.exists:
                payload = doc.to_dict()
                if payload:
                    data = payload.get('data', [])
                    # Load Security Context
                    sec = payload.get('security', {})
                    self.master_key_hash = sec.get('master_key_hash')
                    self.encrypted_master_key = sec.get('encrypted_master_key')
                    self.security_questions = sec.get('questions', [])
            
            # Reconstruct Logic
            for item in data:
                 # Handle missing status on legacy data
                if "status" not in item: item["status"] = "Active"
                
                entry = PasswordEntry(**item)
                self.vault[entry.service] = entry
                
                pass

            # Rebuild Indices from clean Vault (prevents DB duplicates from polluting Heap)
            for entry in self.vault.values():
                plaintext = self.encryption.decrypt_value(entry.encrypted_password)
                p_hash = hashlib.sha256(plaintext.encode()).hexdigest()
                
                self.reuse_map[p_hash].add(entry.service)
                self.username_map[entry.username].add(entry.service)
                heapq.heappush(self.expiry_heap, (entry.expiry_at, entry.service))
                
            # Reconstruct Breach Graph
            for p_hash, services in self.reuse_map.items():
                if len(services) > 1:
                    for s1 in services:
                        for s2 in services:
                            if s1 != s2:
                                self.breach_graph[s1].add(s2)
                                
        except Exception as e:
            print(f"Error loading user context {user_id}: {e}")

    def _save_context(self, user_id: str):
        """Persists the current in-memory vault to Firestore for the user."""
        if not self.db: return
        
        try:
            data = [entry.dict() for entry in self.vault.values()]
            security = {
                "master_key_hash": self.master_key_hash,
                "encrypted_master_key": self.encrypted_master_key,
                "questions": self.security_questions
            }
            self.db.collection('vaults').document(user_id).set({
                'data': data,
                'security': security
            })
        except Exception as e:
            print(f"Error saving user context {user_id}: {e}")

    # --- PUBLIC METHODS NOW ACCEPT user_id ---

    def add_password(self, user_id: str, service: str, username: str, plaintext: str, expiry_days: int = 90):
        with self.lock:
            self._load_context(user_id)
            
            # Cleanup if logic exists
            if service in self.vault:
                self.delete_password(user_id, service)
                self._load_context(user_id) # Reload to be fresh

            encrypted = self.encryption.encrypt_value(plaintext)
            now = time.time()
            expiry = now + (expiry_days * 24 * 3600)
            
            analysis = self.strength_engine.analyze(plaintext)
            strength_score = analysis['score']
            
            p_hash = hashlib.sha256(plaintext.encode()).hexdigest()
            
            # Update Indices (In Memory)
            self.reuse_map[p_hash].add(service)
            reuse_count = len(self.reuse_map[p_hash])
            self.username_map[username].add(service)
            
            entry = PasswordEntry(
                service=service,
                username=username,
                encrypted_password=encrypted,
                created_at=now,
                expiry_at=expiry,
                strength_score=strength_score,
                reuse_count=reuse_count,
                status="Active"
            )
            
            self.vault[service] = entry
            
            self._save_context(user_id)
            return entry

    def delete_password(self, user_id: str, service: str) -> bool:
        with self.lock:
            self._load_context(user_id)
            
            if service not in self.vault:
                return False
                
            del self.vault[service]
            # We don't need complex graph cleanup here because _save_context 
            # just dumps the current dict, and _load_context rebuilds graph 
            # from scratch next time. Much simpler!
            
            self._save_context(user_id)
            return True

    def get_password(self, user_id: str, service: str) -> Optional[str]:
        with self.lock:
            self._load_context(user_id)
            entry = self.vault.get(service)
            if entry:
                return self.encryption.decrypt_value(entry.encrypted_password)
            return None

    def check_and_update_expiries(self, user_id: str):
        with self.lock:
            self._load_context(user_id)
            now = time.time()
            days_7 = 7 * 24 * 3600
            changes = False
            
            for service, entry in self.vault.items():
                old_status = entry.status
                if now > entry.expiry_at: new_status = "Expired"
                elif now > (entry.expiry_at - days_7): new_status = "Expiring Soon"
                else: new_status = "Active"
                    
                if new_status != old_status:
                    entry.status = new_status
                    changes = True
                    
            if changes:
                self._save_context(user_id)

    def get_full_graph(self, user_id: str) -> Dict:
        with self.lock:
            self._load_context(user_id)
            nodes = []
            links = []
            seen_edges = set()
            
            # Nodes
            for service, entry in self.vault.items():
                nodes.append({
                    "id": service,
                    "status": entry.status,
                    "strength_score": entry.strength_score,
                    "reuse_count": entry.reuse_count,
                    "username": entry.username
                })
                
            # Critical Links
            for source, targets in self.breach_graph.items():
                for target in targets:
                    edge_id = tuple(sorted((source, target)))
                    if edge_id not in seen_edges:
                        seen_edges.add(edge_id)
                        links.append({"source": source, "target": target, "type": "critical"})
                        
            # Safe Links
            for username, services in self.username_map.items():
                srv_list = list(services)
                for i in range(len(srv_list)):
                    for j in range(i + 1, len(srv_list)):
                        s1 = srv_list[i]
                        s2 = srv_list[j]
                        edge_id = tuple(sorted((s1, s2)))
                        if edge_id not in seen_edges:
                             links.append({"source": s1, "target": s2, "type": "safe"})
                             
            return {"nodes": nodes, "links": links}

    def check_password_similarity(self, user_id: str, candidate_password: str, exclude_service: str = None) -> Dict:
        with self.lock:
            self._load_context(user_id)
            matches = []
            for service, entry in self.vault.items():
                if service == exclude_service: continue
                try:
                    decrypted = self.encryption.decrypt_value(entry.encrypted_password)
                    report = self.similarity_engine.compute_scores(candidate_password, decrypted)
                    if report['final_score'] > 0.8:
                        matches.append({"service": service, "score": report['final_score'], "details": report})
                except: continue
                
            matches.sort(key=lambda x: x['score'], reverse=True)
            return {"is_similar": len(matches) > 0, "match_count": len(matches), "matches": matches}

    def analyze_password(self, user_id: str, service: str) -> Optional[AnalysisResult]:
        with self.lock:
            self._load_context(user_id)
            entry = self.vault.get(service)
            if not entry: return None
            
            decrypted = self.encryption.decrypt_value(entry.encrypted_password)
            analysis = self.strength_engine.analyze(decrypted)
            impacted = list(self.breach_graph.get(service, []))
            
            return AnalysisResult(
                service=service,
                entropy=analysis['entropy'],
                crack_time_seconds=analysis['crack_time_seconds'],
                crack_time_display=analysis['crack_time_display'],
                strength_desc=analysis['tier'],
                is_reused=len(impacted) > 0,
                breach_impact_services=impacted
            )

    def get_upcoming_expiries(self, user_id: str, limit=5) -> List[Dict]:
        with self.lock:
            self._load_context(user_id)
            sorted_expiries = sorted(self.expiry_heap)
            results = []
            seen_services = set()
            
            for ts, svc in sorted_expiries:
                if len(results) >= limit: break
                if svc not in self.vault: continue
                if self.vault[svc].expiry_at != ts: continue
                if svc in seen_services: continue
                
                seen_services.add(svc)
                results.append({
                    "service": svc,
                    "expiry_date": time.ctime(ts),
                    "days_left": int((ts - time.time()) / 86400)
                })
            return results

    def get_hash_map_view(self, user_id: str, size: int = 47) -> List[Dict]:
        with self.lock:
            self._load_context(user_id)
            buckets = [[] for _ in range(size)]
            
            for service, entry in self.vault.items():
                h = zlib.adler32(service.encode())
                idx = h % size
                buckets[idx].append({
                    "service": service,
                    "username": entry.username,
                    "hash_val": h,
                    "expiry": entry.expiry_at
                })
            return [{"index": i, "items": b} for i, b in enumerate(buckets)]

    def generate_security_report(self, user_id: str) -> Dict:
        with self.lock:
            self._load_context(user_id)
            total_items = 0
            total_entropy = 0.0
            weak_count = 0
            reused_count = 0
            details = []
            
            for service, entry in self.vault.items():
                total_items += 1
                entropy = entry.strength_score
                total_entropy += entropy
                if entropy < 50: weak_count += 1
                is_reused = entry.reuse_count > 1
                if is_reused: reused_count += 1
                
                crack_time = self._estimate_crack_time(entropy)
                details.append({
                    "service": service,
                    "username": entry.username,
                    "entropy": entropy,
                    "crack_time_display": self._format_duration(crack_time),
                    "is_reused": is_reused,
                    "strength_label": "Strong" if entropy > 60 else ("Moderate" if entropy > 40 else "Weak"),
                    "status": "Critical" if (is_reused or entropy < 40) else ("Warning" if entropy < 60 else "Secure")
                })
                
            score = 100
            if total_items > 0:
                avg_entropy = total_entropy / total_items
                if avg_entropy < 50: score -= (50 - avg_entropy)
                score -= (reused_count * 10) 
                score -= (weak_count * 5)
            else: score = 0
                
            return {
                "global_score": max(0, min(100, int(score))),
                "total_passwords": total_items,
                "reused_count": reused_count,
                "weak_count": weak_count,
                "details": sorted(details, key=lambda x: x['entropy'])
            }

    def get_password_details(self, user_id: str, service: str) -> Optional[Dict]:
        with self.lock:
            self._load_context(user_id)
            entry = self.vault.get(service)
            if not entry: return None
            
            decrypted = self.encryption.decrypt_value(entry.encrypted_password)
            return {
                "service": entry.service,
                "username": entry.username,
                "password": decrypted, 
                "expiry_at": entry.expiry_at,
                "reuse_count": entry.reuse_count,
                "status": entry.status
            }

    def get_breach_impact(self, user_id: str, service: str) -> Dict:
        with self.lock:
            self._load_context(user_id)
            if service not in self.vault:
                 return None
            
            critical_impacted = list(self.breach_graph.get(service, []))
            username = self.vault[service].username
            all_same_user = self.username_map.get(username, set())
            
            safe_impacted = [
                s for s in all_same_user 
                if s != service and s not in critical_impacted
            ]
            
            return {
                "service": service,
                "direct_impact_count": len(critical_impacted),
                "impacted_services": critical_impacted, 
                "critical_links": critical_impacted,
                "safe_links": safe_impacted
            }

    def get_service_deep_analysis(self, user_id: str, service: str) -> Dict:
        with self.lock:
            self._load_context(user_id)
            if service not in self.vault:
                return None
                
            entry = self.vault[service]
            decrypted = self.encryption.decrypt_value(entry.encrypted_password)
            
            # Re-use internal analyze logic? analyze_password does load_context.
            # We are already holding lock. calling analyze_password would deadlock if it does "with self.lock" ?
            # YES from RLock? RLock defines reentrant lock. 
            # If thread holds lock, it can acquire it again.
            # So calling self.analyze_password(user_id, service) is SAFE with RLock.
            
            strength_analysis = self.analyze_password(user_id, service)
            
            # Same for similarity
            similarity_report = self.check_password_similarity(user_id, decrypted, exclude_service=service)
            
            return {
                "service": service,
                "strength": strength_analysis,
                "similarity": similarity_report
            }

    def _estimate_crack_time(self, entropy: float) -> float:
        guesses = 2 ** entropy
        return guesses / 10_000_000_000

    def _format_duration(self, seconds: float) -> str:
        if seconds < 1: return "Instant"
        if seconds < 60: return f"{int(seconds)} seconds"
        if seconds < 3600: return f"{int(seconds/60)} minutes"
        if seconds < 86400: return f"{int(seconds/3600)} hours"
        if seconds < 31536000: return f"{int(seconds/86400)} days"
        return f"{int(seconds/31536000)} years"
