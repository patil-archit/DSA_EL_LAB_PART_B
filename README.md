# PassFort - Advanced Zero-Knowledge Vault & Breach Simulator

**PassFort** is an advanced, algorithm-driven password vault designed to demonstrate complex Data Structures & Algorithms (DSA) in a cybersecurity context. Unlike standard vaults, PassFort actively analyzes your cryptographic posture using graph theory, n-gram analysis, and heuristic similarity engines.

---

## 🧠 DSA Core Concepts Implemented

This project is built on top of robust computer science principles:

### 1. Advanced Strength Engine (5-Layer Analysis)
**Algorithms**: `Shannon Entropy`, `Markov Chains`, `Bloom Filters`.
**Data Structures**: 
-   **Bloom Filter**: Probabilistic O(k) lookup for identifying common weak passwords in milliseconds.
-   **BK-Tree**: Metric tree for fast fuzzy string matching (Levenshtein distance) against dictionary attacks.
-   **Markov Chains**: Transitions matrices to detect predictable patterns (e.g., keyboard walks like `qwerty`).

### 2. Multi-Layer Similarity Engine
**Algorithms**: `Levenshtein Distance` (DP), `Jaro-Winkler`, `Cosine Similarity`, `Longest Common Subsequence`.
-   **Purpose**: Prevents pattern reuse (e.g., detecting that `P@ssword123` is similar to `Password!`).
-   **Implementation**: A weighted ensemble model running in-memory O(N*M) checks.

### 3. Breach Propagation Graph
**Data Structure**: Undirected `Adjacency List`.
-   **Purpose**: Visualizes the "Blast Radius" of a single compromised credential.
-   **Logic**: Nodes (Services) are connected if they share a password (Critical Edge) or username (Safe Edge). A DFS/BFS traversal determines the direct and indirect impact analysis.

### 4. Expiry Management
**Data Structure**: `Min-Heap` (Priority Queue).
-   **Purpose**: Efficiently tracking and retrieving the "next expiring" passwords.
-   **Performance**: O(1) access to imminent risks, O(log N) for updates.

### 5. Zero-Knowledge Encryption & Master Key Auth
**Cryptography**: AES (Fernet) Symmetric Encryption & SHA256 Hashing.
-   **Data Security**: Data is encrypted *before* storage. The backend never sees plaintext credentials.
-   **Access Control**: Critical destructive actions (e.g., Deletion) require **Master Key Authentication**.
-   **Key Recovery**: Master Key is wrapped (encrypted) using a key derived from security questions, allowing recovery without backend knowledge of the actual key.

---

## 🚀 Key Features

### 🛡️ Active Vault Dashboard
A "Command Center" style dashboard featuring:
-   **4-Tier Strength Analysis**: 
    -   🟣 **Crypto-Strong** (>90 bits)
    -   🟢 **Strong** (>60 bits)
    -   🟡 **Moderate** (40-60 bits)
    -   🔴 **Weak** (<40 bits)
-   **Health Gauges**: Real-time stats on weak/reused passwords.
-   **Smart Search**: Instant filtering.

### 🧬 Breach Simulation Lab
A playful but powerful visualization tool:
-   **Neural Network View**: Interactive, stabilized node graph showing your digital footprint.
-   **Impact Analysis**: Visualizes exactly which other services would be compromised if a node were breached.
-   **Simulated Hash Map**: Visualizes how internal hash tables store distributed data (using Adler32).

### ⚡ Real-Time Similarity Alerts
-   **Instant Feedback**: As you type a new password, the engine cross-references it against your entire vault.
-   **Detailed Report**: Shows exact match percentages (e.g., *"88% match with Netflix"*).

### 🔐 Master Key Security
-   **Setup & Recovery**: Initialize a master key and recovery questions upon first use.
-   **Protected Actions**: Deleting credentials prompts for Master Key re-authentication.
-   **Self-Recovery**: Recover lost keys by answering security questions correctly (client-side derivation logic).

---

## 🛠️ Tech Stack

### Frontend
-   **React 19**: Modern component-based UI.
-   **TailwindCSS 4**: Utility-first styling with a custom "Cyber-Grid" theme.
-   **Framer Motion**: Complex layout transitions and SVG animations.
-   **Recharts**: Data visualization for vault statistics.
-   **Lucide React**: Consistent iconography.

### Backend
-   **FastAPI**: High-performance Python ASGI server.
-   **Python 3.10+**: Type-hinted core logic.
-   **Firebase Firestore**: NoSQL Cloud Database for multi-user persistence.
-   **Cryptography (Fernet)**: Industrial-grade symmetric encryption.
-   **LangChain**: AI-powered risk explanations and analysis.

---

## 📦 Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/patil-archit/DSA_EL_LAB_PART_B.git
cd DSA_EL_LAB_PART_B
```

### 2. Backend Setup
```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

**Start the Server:**
```bash
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
*The API docs are available at `http://localhost:8000/docs`*

### 3. Frontend Setup
Open a new terminal:
```bash
cd frontend
npm install
npm run dev
```
*Access the app at `http://localhost:5173`*

---

## 🔒 Security Note
This project is an **educational demonstration** for a DSA Lab. While it uses industry-standard encryption libraries, it is designed for a controlled environment. The "Zero-Knowledge" aspects are implemented to demonstrate the architectural pattern.

---
*Developed by Archit Patil*
