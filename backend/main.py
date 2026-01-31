from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional

from vault_logic import PasswordVault, AnalysisResult, SecuritySetupRequest, VerifyKeyRequest, RecoverKeyRequest
from langchain_utils import LangChainExplainer

app = FastAPI(title="Zero-Knowledge Password Vault")

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Vault Helper
vault = PasswordVault()
explainer = LangChainExplainer()

# --- INPUT MODELS ---
class PasswordRequest(BaseModel):
    service: str
    username: str
    password: str
    expiry_days: Optional[int] = 90

class SimilarityCheckRequest(BaseModel):
    password: str

# --- ENDPOINTS ---

@app.get("/")
def read_root(x_user_id: str = Header("default_user", alias="X-User-ID")):
    count = vault.get_vault_count(x_user_id)
    return {"status": "Vault Active", "count": count, "user": x_user_id}

@app.get("/passwords")
def list_passwords(x_user_id: str = Header("default_user", alias="X-User-ID")):
    """Returns a list of all stored services (summary)."""
    return vault.get_all_passwords(x_user_id)

@app.post("/passwords")
def add_password_entry(req: PasswordRequest, x_user_id: str = Header("default_user", alias="X-User-ID")):
    """Adds a new password to the vault and returns analysis."""
    # This also reloads context and saves it safely
    entry = vault.add_password(x_user_id, req.service, req.username, req.password, req.expiry_days)
    
    # We call this separately. It reads fresh data safely.
    analysis = vault.analyze_password(x_user_id, req.service)
    
    explanation = explainer.explain_risk(
        service=req.service, 
        entropy=entry.strength_score, 
        reuse_count=entry.reuse_count, 
        crack_time=analysis.crack_time_display
    )
    
    return {
        "message": "Password saved securely.",
        "analysis": analysis,
        "ai_explanation": explanation
    }

@app.post("/passwords/check-similarity")
def check_similarity(req: SimilarityCheckRequest, x_user_id: str = Header("default_user", alias="X-User-ID")):
    """Checks if the provided password is too similar to any existing password."""
    return vault.check_password_similarity(x_user_id, req.password)

@app.delete("/passwords/{service}")
def delete_password_entry(
    service: str, 
    x_user_id: str = Header("default_user", alias="X-User-ID"),
    x_master_key: str = Header(..., alias="X-Master-Key")
):
    """Deletes a password entry. Requires Master Key."""
    # Verify Key at API Level
    if not vault.verify_master_key(x_user_id, x_master_key):
        raise HTTPException(status_code=403, detail="Invalid Master Key")

    success = vault.delete_password(x_user_id, service)
    if not success:
        # success is False could mean Service Not Found
        raise HTTPException(status_code=404, detail="Service not found")
    return {"message": f"Password for {service} deleted."}

@app.get("/auth/status")
def get_auth_status(x_user_id: str = Header("default_user", alias="X-User-ID")):
    return vault.get_security_status(x_user_id)

@app.post("/auth/setup-keys")
def setup_keys(req: SecuritySetupRequest, x_user_id: str = Header("default_user", alias="X-User-ID")):
    try:
        return vault.setup_master_key(x_user_id, req.questions)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/auth/verify-key")
def verify_key(req: VerifyKeyRequest, x_user_id: str = Header("default_user", alias="X-User-ID")):
    is_valid = vault.verify_master_key(x_user_id, req.key)
    return {"valid": is_valid}

@app.post("/auth/recover-key")
def recover_key(req: RecoverKeyRequest, x_user_id: str = Header("default_user", alias="X-User-ID")):
    key = vault.recover_master_key(x_user_id, req.answers)
    if not key:
        raise HTTPException(status_code=400, detail="Incorrect answers")
    return {"master_key": key}

@app.get("/passwords/{service}")
def get_password_details(service: str, x_user_id: str = Header("default_user", alias="X-User-ID")):
    """Retrieve details (decrypted) for a service."""
    result = vault.get_password_details(x_user_id, service)
    if not result:
        raise HTTPException(status_code=404, detail="Service not found")
    return result

@app.get("/dashboard/stats")
def get_dashboard_stats(x_user_id: str = Header("default_user", alias="X-User-ID")):
    """Returns global stats for the dashboard."""
    return vault.get_dashboard_metrics(x_user_id)

@app.get("/impact/{service}")
def get_breach_impact(service: str, x_user_id: str = Header("default_user", alias="X-User-ID")):
    """Returns the graph of services that would be compromised if this service is breached."""
    result = vault.get_breach_impact(x_user_id, service)
    if not result:
        raise HTTPException(status_code=404, detail="Service not found")
    return result

@app.get("/simulation/graph")
def get_simulation_graph(x_user_id: str = Header("default_user", alias="X-User-ID")):
    """Returns the full node/link graph for the visualization."""
    return vault.get_full_graph(x_user_id)

@app.get("/analysis/report")
def get_full_security_report(x_user_id: str = Header("default_user", alias="X-User-ID")):
    """Generates a comprehensive security report for the entire vault."""
    return vault.generate_security_report(x_user_id)

@app.get("/passwords/{service}/analysis")
def get_service_analysis(service: str, x_user_id: str = Header("default_user", alias="X-User-ID")):
    """Returns a deep analysis for a specific service."""
    result = vault.get_service_deep_analysis(x_user_id, service)
    if not result:
        raise HTTPException(status_code=404, detail="Service not found")
    return result

# --- VISUALIZATION ENDPOINTS ---

@app.get("/visualize/heap")
def get_heap_structure(x_user_id: str = Header("default_user", alias="X-User-ID")):
    """Returns the raw min-heap array for visualization."""
    return vault.get_heap_data(x_user_id)

@app.get("/visualize/hashmap")
def get_hashmap_simulation(size: int = 47, x_user_id: str = Header("default_user", alias="X-User-ID")):
    """Returns the simulated hash map layout."""
    return vault.get_hash_map_view(x_user_id, size)
