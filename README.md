# PassFort - Zero-Knowledge Password Vault

**PassFort** is a high-security, local-first password vault designed to demonstrate algorithmic security concepts. It features a zero-knowledge architecture, ensuring your data is encrypted locally before ever touching storage. The vault provides real-time analysis of password strength using Shannon Entropy and estimates cracking time based on modern GPU cluster capabilities.

## 🚀 Features

*   **Zero-Knowledge Architecture**: Client-side encryption ensures only you hold the keys.
*   **Algorithmic Security Analysis**: Real-time calculation of Shannon Entropy for every password.
*   **Breach Impact Visualization**: Graph-based visualization to show how one compromised password can cascade to other services (reuse/username links).
*   **Local Persistence**: Encrypted data is stored securely in a local JSON vault.
*   **Modern UI**: A premium, "glassmorphism" aesthetic built with React and Tailwind CSS.

## 🛠️ Tech Stack

### Frontend
-   **React**: UI Library
-   **Tailwind CSS**: Styling
-   **Framer Motion**: Animations
-   **Lucide React**: Icons
-   **Recharts**: Data Visualization

### Backend
-   **FastAPI**: High-performance Python web framework
-   **Python 3.x**: Core logic
-   **Cryptography**: Fernet (Symmetric Encryption)

## 📦 Installation & Setup

### Prerequisites
-   Node.js & npm
-   Python 3.8+

### 1. Clone the Repository
```bash
git clone https://github.com/patil-archit/DSA_EL_LAB_PART_B.git
cd DSA_EL_LAB_PART_B
```

### 2. Backend Setup
Navigate to the backend directory and set up a virtual environment.
```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Start the backend server:
```bash
# Make sure you are in the backend directory with venv activated
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
*The backend runs on `http://localhost:8000`*

### 3. Frontend Setup
Open a new terminal, navigate to the frontend directory.
```bash
cd frontend
npm install
npm run dev
```
*The frontend runs on `http://localhost:5173` (or similar)*

## 🖥️ Usage

1.  Open your browser and go to `http://localhost:5173`.
2.  **Sign Up** or **Login** (This is a local simulation, no real email required).
3.  **Vault**: Add services and passwords.
4.  **Analysis**: Check the "Analysis" tab to see your security score and breach impact graph.
5.  **Data**: Your vault is saved to `backend/vault_data.json`.

## 🔒 Security Note
This project is an **educational demonstration** of security concepts (DSA Lab). While it uses real encryption, it is designed for a lab environment.

---
*Created by Archit Patil*
