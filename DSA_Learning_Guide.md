# DSA Learning Guide: PassFort Project

This guide breaks down the Data Structures and Algorithms (DSA) used in the PassFort project, analyzing **Complexity**, **Alternatives**, and **Learning Time**.

## ⏱️ Estimated Learning Time
*   **Total Time**: ~4 - 6 Hours (Intermediate Level) aka "One Weekend Deep Dive"
*   **Breakdown**:
    *   **Core Concepts (Heaps, Graphs)**: 1-2 Hours
    *   **Advanced Structures (BK-Trees, Bloom Filters)**: 2-3 Hours
    *   **Algorithms (DP, Entropy)**: 1 Hour

---

## 1. Bloom Filter (Weakness Detection)
**File**: `backend/strength_engine.py`

### What is it?
A space-efficient probabilistic data structure used to test if an element is a member of a set. It can tell you "Definitely No" or "Probably Yes", but never "Definitely Yes" (False Positives exist).

### Complexity
*   **Time**: $O(k)$ where $k$ is the number of hash functions (Instant lookup).
*   **Space**: $O(m)$ bits, where $m$ is the bit array size. Extremely small compared to storing actual strings.

### Comparison
| Structure | Time | Space | Pros/Cons |
| :--- | :--- | :--- | :--- |
| **Bloom Filter** (Used) | $O(k)$ | **Tiny** (Bits) | ✅ Fast, Tiny memory usage. <br> ❌ False positives possible. |
| **Hash Set** (Alternative) | $O(1)$ | **Huge** (Strings) | ✅ 100% Accurate. <br> ❌ Stores every full password string (GBs of RAM). |
| **Linear List** | $O(N)$ | Huge | ❌ Too slow for millions of items. |

---

## 2. BK-Tree (Burkhard-Keller Tree)
**File**: `backend/strength_engine.py`

### What is it?
A metric tree specifically designed for discrete metric spaces (like Levenshtein Distance). It organizes words by their edit distance from a parent node.

### Complexity
*   **Time (Search)**: $O(log N)$ on average for fuzzy matching (though strictly worst-case can be $O(N)$).
*   **Space**: $O(N)$ nodes.

### Comparison
| Structure | Fuzzy Search Time | Pros/Cons |
| :--- | :--- | :--- |
| **BK-Tree** (Used) | $O(log N)$ | ✅ Optimizes "Find words similar to X". Drastically prunes search space. |
| **Linear Scan** | $O(N \times L)$ | ❌ Must compare input vs *every single word* in dictionary. Too slow. |
| **Trie** | $O(L)$ | ❌ Good for *prefix* match, but bad for fuzzy/edit-distance match. |

---

## 3. Min-Heap (Expiry Management)
**File**: `backend/vault_logic.py` (`heapq`)

### What is it?
A binary tree structure where the parent is always smaller (or effectively higher priority) than its children. The "root" is always the minimum element (soonest expiry date).

### Complexity
*   **Time (Insert)**: $O(log N)$
*   **Time (Get Min)**: $O(1)$
*   **Time (Pop Min)**: $O(log N)$
*   **Space**: $O(N)$

### Comparison
| Structure | Find Next Expiry | Insert | Pros/Cons |
| :--- | :--- | :--- | :--- |
| **Min-Heap** (Used) | **$O(1)$** | $O(\log N)$ | ✅ Perfect for "Who expires next?". Always keeps the soonest at the top. |
| **Sorted List** | $O(1)$ | $O(N)$ | ❌ Adding a new password requires shifting the whole list to keep it sorted. |
| **Unsorted List** | $O(N)$ | $O(1)$ | ❌ Finding the soonest expiry requires checking every single item. |

---

## 4. Graph (Adjacency List)
**File**: `backend/vault_logic.py` (`breach_graph`)

### What is it?
A collection of Nodes (Services) and Edges (Relationships).
*   **Critical Edge**: Shared Password.
*   **Safe Edge**: Shared Username.

### Complexity
*   **Space**: $O(V + E)$ (Vertices + Edges).
*   **Traversal (BFS/DFS)**: $O(V + E)$.

### Comparison
| Representation | Space | Lookups | Pros/Cons |
| :--- | :--- | :--- | :--- |
| **Adjacency List** (Used) | **Low** ($V+E$) | Fast neighbors | ✅ Efficient for sparse graphs (most services don't connect to *all* others). |
| **Adjacency Matrix** | **High** ($V^2$) | Fast check | ❌ Wastes massive memory if connections are few. |

---

## 5. Levenshtein Distance (Dynamic Programming)
**File**: `backend/strength_engine.py`

### What is it?
A mathematical logic to calculate the minimum number of single-character edits (insertions, deletions, or substitutions) required to change one word into another.

### Complexity
*   **Time**: $O(N \times M)$ where N and M are string lengths.
*   **Space**: $O(N \times M)$ (Matrix) or optimized to $O(min(N,M))$ (Row reduction).

### Alternative
*   **Hamming Distance**: $O(N)$ but only works for strings of equal length (useless for real passwords).
*   **Jaccard Similarity**: Fast set intersection, but ignores character order (different logic).

---

## 6. Markov Chains (Entropy)
**File**: `backend/strength_engine.py`

### What is it?
It calculates the probability of the *next* character given the *current* one. Used to detect predictable patterns like "er", "th", "12".

### Complexity
*   **Time**: $O(N)$ (One pass through the password).

### Context
Unlike **Shannon Entropy** (which just counts generic character randomness), Markov Chains understand **structure** (human language patterns).
