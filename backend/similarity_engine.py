from typing import Dict, List, Set
import difflib
import math

class SimilarityEngine:
    """
    Analyzes similarity between passwords to detect reuse patterns.
    Implements Levenshtein, N-Grams, Keyboard Distance, and LCS.
    """
    def __init__(self):
        # QWERTY Adjacency Graph (Partial)
        self.keyboard_adj = self._build_keyboard_adj()

    def _build_keyboard_adj(self) -> Dict[str, Set[str]]:
        adj = {}
        rows = [
            "qwertyuiop[]",
            "asdfghjkl;'",
            "zxcvbnm,./",
            "1234567890-="
        ]
        # Build horizontal adjacencies
        for row in rows:
            for i in range(len(row) - 1):
                u, v = row[i], row[i+1]
                self._add_edge(adj, u, v)
        return adj

    def _add_edge(self, adj, u, v):
        if u not in adj: adj[u] = set()
        if v not in adj: adj[v] = set()
        adj[u].add(v)
        adj[v].add(u)

    def compute_scores(self, s1: str, s2: str) -> Dict:
        """
        Computes detailed similarity scores between two strings.
        Returns a dict with breakdown and final weighted score (0-1).
        """
        if not s1 or not s2:
            return {
                "final_score": 0.0,
                "levenshtein": 0.0,
                "keyboard_similarity": 0.0,
                "ngram_cosine": 0.0,
                "lcs_ratio": 0.0
            }

        s1_lower = s1.lower()
        s2_lower = s2.lower()

        # 1. Levenshtein Ratio (using difflib as proxy, close enough to 1 - dist/len)
        lev_ratio = difflib.SequenceMatcher(None, s1_lower, s2_lower).ratio()

        # 2. Longest Common Subsequence (LCS) Ratio
        lcs_len = self._lcs_length(s1_lower, s2_lower)
        lcs_ratio = lcs_len / min(len(s1), len(s2)) if min(len(s1), len(s2)) > 0 else 0

        # 3. N-Gram Jaccard (Bigrams)
        bigrams1 = self._get_bigrams(s1_lower)
        bigrams2 = self._get_bigrams(s2_lower)
        if not bigrams1 or not bigrams2:
            ngram_score = 0.0
        else:
            intersection = len(bigrams1 & bigrams2)
            union = len(bigrams1 | bigrams2)
            ngram_score = intersection / union if union > 0 else 0

        # 4. Keyboard Similarity (Shared Adjacency Patterns)
        # Check how many bigrams in s1 exist in keyboard adj AND in s2
        kb_score = self._compute_keyboard_score(s1_lower, s2_lower)

        # Weighted Ensemble Score
        # Levenshtein is usually the strongest indicator for passwords
        final_score = (lev_ratio * 0.4) + (lcs_ratio * 0.3) + (ngram_score * 0.2) + (kb_score * 0.1)

        return {
            "final_score": round(final_score, 2),
            "levenshtein": round(lev_ratio, 2),
            "lcs_ratio": round(lcs_ratio, 2),
            "ngram_cosine": round(ngram_score, 2), # Using Jaccard as proxy for "Cosine" label
            "keyboard_similarity": round(kb_score, 2)
        }

    def _lcs_length(self, x: str, y: str) -> int:
        m = len(x)
        n = len(y)
        dp = [[0] * (n + 1) for _ in range(m + 1)]
        for i in range(1, m + 1):
            for j in range(1, n + 1):
                if x[i-1] == y[j-1]:
                    dp[i][j] = dp[i-1][j-1] + 1
                else:
                    dp[i][j] = max(dp[i-1][j], dp[i][j-1])
        return dp[m][n]

    def _get_bigrams(self, s: str) -> Set[str]:
        return {s[i:i+2] for i in range(len(s) - 1)}

    def _compute_keyboard_score(self, s1: str, s2: str) -> float:
        """
        Checks if both strings traverse similar keyboard paths.
        Simplified: Jaccard index of their "keyboard bigrams".
        """
        # Filter bigrams that are actually physically adjacent on keyboard
        kb_bigrams1 = {b for b in self._get_bigrams(s1) if self._is_kb_adjacent(b)}
        kb_bigrams2 = {b for b in self._get_bigrams(s2) if self._is_kb_adjacent(b)}
        
        if not kb_bigrams1 or not kb_bigrams2:
            return 0.0
            
        intersection = len(kb_bigrams1 & kb_bigrams2)
        union = len(kb_bigrams1 | kb_bigrams2)
        return intersection / union

    def _is_kb_adjacent(self, bigram: str) -> bool:
        if len(bigram) != 2: return False
        u, v = bigram[0], bigram[1]
        if u == v: return False # Repeats aren't "walks"
        return v in self.keyboard_adj.get(u, set())
