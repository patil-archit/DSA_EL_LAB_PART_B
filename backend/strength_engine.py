import math
import collections
import hashlib
import re
from typing import List, Dict, Set, Tuple, Optional

# --- LAYER 1: DATA STRUCTURES ---

class BloomFilter:
    """
    Probabilistic Data Structure for O(k) membership testing.
    Used for checking against a massive set of common passwords.
    """
    def __init__(self, size: int = 100000, hash_count: int = 3):
        self.size = size
        self.hash_count = hash_count
        self.bit_array = [0] * size

    def add(self, string: str):
        for seed in range(self.hash_count):
            result = int(hashlib.md5(f"{string}{seed}".encode()).hexdigest(), 16)
            self.bit_array[result % self.size] = 1

    def contains(self, string: str) -> bool:
        for seed in range(self.hash_count):
            result = int(hashlib.md5(f"{string}{seed}".encode()).hexdigest(), 16)
            if self.bit_array[result % self.size] == 0:
                return False
        return True

class StringMetrics:
    @staticmethod
    def levenshtein(s1: str, s2: str) -> int:
        if len(s1) < len(s2):
            return StringMetrics.levenshtein(s2, s1)
        if len(s2) == 0:
            return len(s1)
        previous_row = range(len(s2) + 1)
        for i, c1 in enumerate(s1):
            current_row = [i + 1]
            for j, c2 in enumerate(s2):
                insertions = previous_row[j + 1] + 1
                deletions = current_row[j] + 1
                substitutions = previous_row[j] + (c1 != c2)
                current_row.append(min(insertions, deletions, substitutions))
            previous_row = current_row
        return previous_row[-1]

class BKTree:
    """
    Metric Tree for fuzzy searching.
    Allows finding words within edit distance N in O(log matches).
    """
    def __init__(self, dist_fn):
        self.root = None
        self.dist_fn = dist_fn
        self.tree = {} # Implicit tree via dict of edges

    def add(self, word):
        if self.root is None:
            self.root = (word, {})
            return

        node = self.root
        while True:
            parent_word, children = node
            d = self.dist_fn(word, parent_word)
            if d in children:
                node = children[d]
            else:
                children[d] = (word, {})
                break

    def search(self, word, tolerance):
        if self.root is None:
            return []
            
        results = []
        candidates = collections.deque([self.root])
        
        while candidates:
            parent_word, children = candidates.popleft()
            d = self.dist_fn(word, parent_word)
            
            if d <= tolerance:
                results.append((parent_word, d))
                
            low = d - tolerance
            high = d + tolerance
            
            for k in children:
                if low <= k <= high:
                    candidates.append(children[k])
                    
        return results

    def trace_search(self, word: str, tolerance: int) -> Dict:
        """
        Returns a detailed trace of the search process for visualization.
        """
        if self.root is None:
            return {"trace": [], "results": []}
            
        trace_steps = []
        results = []
        candidates = collections.deque([self.root])
        
        step_id = 0
        
        while candidates:
            parent_word, children = candidates.popleft()
            d = self.dist_fn(word, parent_word)
            
            trace_steps.append({
                "step": step_id,
                "node": parent_word,
                "distance": d,
                "action": "visit",
                "tolerance_check": f"{d} <= {tolerance}",
                "is_match": d <= tolerance
            })
            step_id += 1
            
            if d <= tolerance:
                results.append((parent_word, d))
                
            low = d - tolerance
            high = d + tolerance
            
            # Record children exploration
            child_actions = []
            for k in children:
                is_explored = low <= k <= high
                child_word = children[k][0]
                child_actions.append({
                    "edge_weight": k,
                    "child_node": child_word,
                    "explored": is_explored,
                    "range_check": f"{low} <= {k} <= {high}"
                })
                if is_explored:
                    candidates.append(children[k])
            
            trace_steps[-1]["children_analysis"] = child_actions

        return {
            "query": word,
            "tolerance": tolerance,
            "trace": trace_steps,
            "results": results
        }

    def get_structure(self, node=None, depth=0, max_depth=3):
        """Returns a simplified JSON structure of the tree for rendering."""
        if node is None:
            if self.root is None: return None
            node = self.root
            
        word, children = node
        
        # Limit depth for visualization sanity
        if depth >= max_depth:
            return {"name": word, "children": []}
            
        child_nodes = []
        for dist, child in children.items():
            child_struct = self.get_structure(child, depth + 1, max_depth)
            child_struct["edge"] = dist
            child_nodes.append(child_struct)
            
        return {"name": word, "children": child_nodes}

# --- LAYER 2: NORMALIZATION ---

class Normalizer:
    LEET_MAP = str.maketrans({'@': 'a', '4': 'a', '3': 'e', '0': 'o', '1': 'l', '$': 's', '5': 's', '7': 't', '!': 'i'})
    
    @staticmethod
    def canonicalize(password: str) -> str:
        # 1. Lowercase
        p = password.lower()
        # 2. Leetspeak decode
        p = p.translate(Normalizer.LEET_MAP)
        # 3. Collapse repeats (aa -> a)
        p = re.sub(r'(.)\1+', r'\1', p)
        return p

# --- LAYER 3: ENTROPY MODELS ---

class EntropyModels:
    @staticmethod
    def shannon_entropy(password: str) -> float:
        if not password: return 0.0
        charset_size = 0
        if any(c.islower() for c in password): charset_size += 26
        if any(c.isupper() for c in password): charset_size += 26
        if any(c.isdigit() for c in password): charset_size += 10
        if any(not c.isalnum() for c in password): charset_size += 32
        if charset_size == 0: charset_size = 1
        return len(password) * math.log2(charset_size)

    @staticmethod
    def markov_entropy(password: str) -> float:
        """Simplified bigram probability estimation."""
        COMMON_BIGRAMS = {'th', 'he', 'in', 'er', 'an', 're', '12', '23', 'qw', 'as'}
        n = len(password)
        if n < 2: return EntropyModels.shannon_entropy(password)
        
        score = 0.0
        for i in range(n - 1):
            pair = password[i:i+2].lower()
            if pair in COMMON_BIGRAMS:
                score += 1.5 # Low randomness
            else:
                score += 4.0 # Higher randomness
        return score

# --- LAYER 4: STRUCTURAL ANALYSIS ---

class StructuralAnalyzer:
    KEYBOARD_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890"]
    
    @staticmethod
    def keyboard_patterns(password: str) -> int:
        """Detects keyboard walks (e.g. 'qwerty'). Returns count of pattern chars."""
        p = password.lower()
        count = 0
        for i in range(len(p) - 2):
            triplet = p[i:i+3]
            for row in StructuralAnalyzer.KEYBOARD_ROWS:
                if triplet in row or triplet in row[::-1]:
                    count += 3
                    break
        return count

# --- CORE ENGINE ---

class StrengthEngine:
    def __init__(self):
        # Initialize Weakness Detectors
        self.weak_bloom = BloomFilter(size=5000)
        self.bk_tree = BKTree(StringMetrics.levenshtein)
        
        # Populate with some common passwords for demo
        common_passwords = ["password", "123456", "qwerty", "admin", "welcome", "love", "monkey"]
        for pw in common_passwords:
            self.weak_bloom.add(pw)
            self.bk_tree.add(pw)

    def analyze(self, password: str) -> Dict:
        if not password:
            return {"score": 0, "tier": "Very Weak", "explanation": "Empty password"}

        # 1. Normalization
        canon = Normalizer.canonicalize(password)
        
        # 2. Entropy
        shannon = EntropyModels.shannon_entropy(password)
        markov = EntropyModels.markov_entropy(password)
        
        # 3. Structural
        kb_pattern_len = StructuralAnalyzer.keyboard_patterns(password)
        has_kb_walk = kb_pattern_len > 2
        
        # 4. Weakness Detection
        is_common = self.weak_bloom.contains(password) # Bloom Filter O(k)
        fuzzy_matches = self.bk_tree.search(canon, tolerance=2) # BK-Tree O(log N)
        
        # 5. Attack Cost Modeling
        guesses = 2 ** shannon
        if has_kb_walk: guesses /= 100 # Rule based penalty
        if len(fuzzy_matches) > 0: guesses /= 1000 # Dictionary penalty
        
        crack_seconds = guesses / 10_000_000_000
        
        # 6. Ensemble Scoring (0-100)
        score = 0
        score += min(80, shannon) # Cap entropy contribution higher
        score += min(30, markov * 0.5)
        
        # Penalties
        deductions = 0
        explanations = []
        
        if len(password) < 8:
            deductions += 40
            explanations.append("Too short (<8 chars)")
        if has_kb_walk:
            deductions += 20
            explanations.append("Contains keyboard walk pattern")
        if len(fuzzy_matches) > 0:
            deductions += 50
            explanations.append(f"Similar to dictionary word '{fuzzy_matches[0][0]}'")
        if is_common:
            deductions += 30
            explanations.append("Flagged by common password filter")
        if not any(c.isdigit() for c in password) or not any(c.isupper() for c in password):
             deductions += 10
             explanations.append("Missing character variety")

        final_score = max(0, min(100, score - deductions))
        
        # Tier logic
        if final_score < 40: tier = "Weak"
        elif final_score < 70: tier = "Moderate"
        elif final_score < 90: tier = "Strong"
        else: tier = "Cryptographically Strong"

        return {
            "score": int(final_score),
            "tier": tier,
            "entropy": round(shannon, 1),
            "crack_time_seconds": crack_seconds,
            "crack_time_display": self._format_time(crack_seconds),
            "warnings": explanations,
            "metrics": {
                "shannon": round(shannon, 1),
                "markov": round(markov, 1),
                "keyboard_walk": has_kb_walk,
                "dictionary_match": len(fuzzy_matches) > 0
            }
        }

    def _format_time(self, seconds: float) -> str:
        if seconds < 1: return "Instant"
        if seconds < 60: return f"{int(seconds)} sec"
        if seconds < 3600: return f"{int(seconds/60)} min"
        if seconds < 86400: return f"{int(seconds/3600)} hr"
        if seconds < 31536000: return f"{int(seconds/86400)} days"
        return f"{int(seconds/31536000)} years"
