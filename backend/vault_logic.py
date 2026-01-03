import heapq
import time
import math
import hashlib
import json
import os
from collections import defaultdict
from typing import List, Dict, Set, Optional, Tuple
from pydantic import BaseModel

from encryption import EncryptionManager

# --- Data Models ---
class PasswordEntry(BaseModel):
    service: str
    username: str
    encrypted_password: str
    created_at: float
    expiry_at: float
    strength_score: float
    reuse_count: int

class AnalysisResult(BaseModel):
    service: str
    entropy: float
    crack_time_seconds: float
    crack_time_display: str
    strength_desc: str
    is_reused: bool
    breach_impact_services: List[str]

# --- Algorithms & Data Structures ---

class PasswordVault:
    def __init__(self):
        self.encryption = EncryptionManager()
        self.VAULT_FILE = "vault_data.json"
        
        # O(1) Storage: HashMap<Service, PasswordEntry>
        self.vault: Dict[str, PasswordEntry] = {}
        
        # Reuse Detection: HashMap<PasswordHash, Set<Service>>
        self.reuse_map: Dict[str, Set[str]] = defaultdict(set)

        # Username Reuse: HashMap<Username, Set<Service>>
        self.username_map: Dict[str, Set[str]] = defaultdict(set)
        
        # Aging: Min-Heap [(expiry_timestamp, service)]
        self.expiry_heap: List[Tuple[float, str]] = []
        
        # Breach Impact: Adjacency List (Graph) Dict<Service, List[Service]>
        self.breach_graph: Dict[str, Set[str]] = defaultdict(set)

        # Load data from file if exists
        self.load_vault()

    def load_vault(self):
        """Loads vault data from JSON file and reconstructs secondary structures."""
        if not os.path.exists(self.VAULT_FILE):
            return

        try:
            with open(self.VAULT_FILE, 'r') as f:
                data = json.load(f)
                
            for item in data:
                entry = PasswordEntry(**item)
                self.vault[entry.service] = entry
                
                # Reconstruct Maps & Graph
                # 1. Decrypt for hash (needed for reuse map)
                plaintext = self.encryption.decrypt_value(entry.encrypted_password)
                p_hash = hashlib.sha256(plaintext.encode()).hexdigest()
                
                # 2. Update Reuse Map
                self.reuse_map[p_hash].add(entry.service)
                
                # 3. Update Username Map
                self.username_map[entry.username].add(entry.service)
                
                # 4. Update Heap
                heapq.heappush(self.expiry_heap, (entry.expiry_at, entry.service))
                
            # 5. Reconstruct Breach Graph (After all items loaded)
            for p_hash, services in self.reuse_map.items():
                if len(services) > 1:
                    for s1 in services:
                        for s2 in services:
                            if s1 != s2:
                                self.breach_graph[s1].add(s2)

            print(f"Loaded {len(self.vault)} items from vault.")

        except Exception as e:
            print(f"Error loading vault: {e}")

    def save_vault(self):
        """Saves current vault dictionary to JSON file."""
        try:
            data = [entry.dict() for entry in self.vault.values()]
            with open(self.VAULT_FILE, 'w') as f:
                json.dump(data, f, indent=4)
        except Exception as e:
            print(f"Error saving vault: {e}")

    def add_password(self, service: str, username: str, plaintext: str):
        """
        Adds a password to the vault.
        - Encrypts before storage.
        - Updates Reuse Map.
        - Updates Username Map.
        - Updates Expiry Heap.
        - Updates Breach Impact Graph.
        """
        # If service exists, cleanup old data first (reuse map, graph)
        if service in self.vault:
            self.delete_password(service)

        encrypted = self.encryption.encrypt_value(plaintext)
        now = time.time()
        expiry = now + (90 * 24 * 3600)  # 90 days expiry policy
        
        # Calculate strength metrics
        entropy = self._calculate_entropy(plaintext)
        
        # Hash for reuse detection (SHA-256 of plaintext)
        p_hash = hashlib.sha256(plaintext.encode()).hexdigest()
        
        # Update Reuse Map
        self.reuse_map[p_hash].add(service)
        reuse_count = len(self.reuse_map[p_hash])

        # Update Username Map
        self.username_map[username].add(service)
        
        # Update Breach Graph (Connect all services with same password)
        # For every other service in this hash bucket, add an edge
        for other_service in self.reuse_map[p_hash]:
            if other_service != service:
                self.breach_graph[service].add(other_service)
                self.breach_graph[other_service].add(service)
        
        entry = PasswordEntry(
            service=service,
            username=username,
            encrypted_password=encrypted,
            created_at=now,
            expiry_at=expiry,
            strength_score=entropy,
            reuse_count=reuse_count
        )
        
        self.vault[service] = entry
        heapq.heappush(self.expiry_heap, (expiry, service))
        
        self.save_vault() # PERSIST
        return entry

    def delete_password(self, service: str) -> bool:
        """
        Removes a password from the vault and cleans up graph/maps.
        """
        entry = self.vault.get(service)
        if not entry:
            return False
            
        # 1. Decrypt to get hash
        plaintext = self.encryption.decrypt_value(entry.encrypted_password)
        p_hash = hashlib.sha256(plaintext.encode()).hexdigest()
        
        # 2. Remove from Reuse Map
        if p_hash in self.reuse_map:
            self.reuse_map[p_hash].discard(service)
            if not self.reuse_map[p_hash]:
                del self.reuse_map[p_hash]

        # 3. Remove from Username Map
        if entry.username in self.username_map:
            self.username_map[entry.username].discard(service)
            if not self.username_map[entry.username]:
                del self.username_map[entry.username]
                
        # 4. Remove form Breach Graph
        # Remove edges from neighbors back to this service
        neighbors = self.breach_graph.get(service, set())
        for neighbor in neighbors:
            if neighbor in self.breach_graph:
                self.breach_graph[neighbor].discard(service)
        # Remove service node itself
        if service in self.breach_graph:
            del self.breach_graph[service]
            
        # 5. Remove from Vault
        del self.vault[service]
        
        # 6. Remove from Heap (Lazy deletion)
        
        self.save_vault() # PERSIST
        return True

    def get_password(self, service: str) -> Optional[str]:
        """Returns DECROPTED password for a service."""
        entry = self.vault.get(service)
        if entry:
            return self.encryption.decrypt_value(entry.encrypted_password)
        return None

    def analyze_password(self, service: str) -> Optional[AnalysisResult]:
        """Performs algorithmic analysis on a stored password."""
        entry = self.vault.get(service)
        if not entry:
            return None
            
        plaintext = self.encryption.decrypt_value(entry.encrypted_password)
        entropy = self._calculate_entropy(plaintext)
        crack_time = self._estimate_crack_time(entropy)
        
        # Find impacted services using BFS/DFS on Breach Graph?
        # Since our graph is cliques of reused passwords, neighbors are sufficient.
        # But if we had "username" links, it would be a true traversal.
        # For now, just immediate neighbors in the reused password clique.
        impacted = list(self.breach_graph.get(service, []))
        
        return AnalysisResult(
            service=service,
            entropy=entropy,
            crack_time_seconds=crack_time,
            crack_time_display=self._format_duration(crack_time),
            strength_desc="Strong" if entropy > 60 else "Weak",
            is_reused=len(impacted) > 0,
            breach_impact_services=impacted
        )

    def get_upcoming_expiries(self, limit=5) -> List[Dict]:
        """Peeks at the min-heap to find next expiring passwords."""
        # We can't easily iterate a heap in order without popping, but we can copy or sort small slice.
        # For efficiency, we can just sort the whole heap (O(N log N)) or smallest N (O(N log k)).
        # Since this is local and N is small (<1000), sorted(heap) is fine.
        sorted_expiries = sorted(self.expiry_heap)
        results = []
        
        seen_services = set()
        
        for ts, svc in sorted_expiries:
            if len(results) >= limit:
                break
            
            # 1. Filter out deleted services (lazy deletion check)
            if svc not in self.vault:
                continue
                
            # 2. Filter out duplicates (if multiple entries for same service exist in heap)
            # (Though with our current logic, we don't remove old heap entries on update, so duplicates exist!)
            # We must only show the LATEST expiry or just ensuring we don't show duplicates.
            # Ideally, we should check if this timestamp matches the CURRENT entry's expiry.
            current_entry = self.vault[svc]
            if current_entry.expiry_at != ts:
                continue # This is an old heap entry for this service
                
            if svc in seen_services:
                continue
                
            seen_services.add(svc)
            
            results.append({
                "service": svc,
                "expiry_date": time.ctime(ts),
                "days_left": int((ts - time.time()) / 86400)
            })
            
        return results

    def generate_security_report(self) -> Dict:
        """Generates a comprehensive security report for all items in the vault."""
        total_items = 0
        total_entropy = 0.0
        weak_count = 0
        reused_count = 0
        details = []
        
        for service, entry in self.vault.items():
            total_items += 1
            
            # Decrypt to analyze (or use stored strength_score if trusted)
            # We used stored score for speed
            entropy = entry.strength_score
            total_entropy += entropy
            
            if entropy < 50:
                weak_count += 1
                
            is_reused = entry.reuse_count > 1
            if is_reused:
                reused_count += 1
                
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
            
        # Global Score Calculation
        # Base starts at 100. Deduct for issues.
        # This is a heuristic score.
        score = 100
        if total_items > 0:
            avg_entropy = total_entropy / total_items
            # Deduct if avg entropy is low
            if avg_entropy < 50: score -= (50 - avg_entropy)
            
            # Deduct for reused passwords heavily
            score -= (reused_count * 10) 
            
            # Deduct for weak passwords
            score -= (weak_count * 5)
        else:
            score = 0 # Empty vault
            
        return {
            "global_score": max(0, min(100, int(score))),
            "total_passwords": total_items,
            "reused_count": reused_count,
            "weak_count": weak_count,
            "details": sorted(details, key=lambda x: x['entropy']) # Sort by weakest first
        }



    def _calculate_entropy(self, password: str) -> float:
        """Calculates Shannon entropy in bits."""
        if not password: 
            return 0.0
        
        charset_size = 0
        if any(c.islower() for c in password): charset_size += 26
        if any(c.isupper() for c in password): charset_size += 26
        if any(c.isdigit() for c in password): charset_size += 10
        if any(not c.isalnum() for c in password): charset_size += 32 
        
        if charset_size == 0: charset_size = 1 # avoid log(0)
        
        entropy = len(password) * math.log2(charset_size)
        return round(entropy, 2)

    def _estimate_crack_time(self, entropy: float) -> float:
        """
        Estimates crack time assuming an attacker can make 10^10 guesses/second.
        Reference: High-end GPU clusters.
        """
        guesses = 2 ** entropy
        guesses_per_second = 10_000_000_000 # 10 Billion guesses/sec
        seconds = guesses / guesses_per_second
        return seconds

    def _format_duration(self, seconds: float) -> str:
        if seconds < 1: return "Instant"
        if seconds < 60: return f"{int(seconds)} seconds"
        if seconds < 3600: return f"{int(seconds/60)} minutes"
        if seconds < 86400: return f"{int(seconds/3600)} hours"
        if seconds < 31536000: return f"{int(seconds/86400)} days"
        return f"{int(seconds/31536000)} years"
