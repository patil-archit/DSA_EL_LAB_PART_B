from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional

from vault_logic import PasswordVault, AnalysisResult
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

# Initialize Singleton Classes
vault = PasswordVault()
explainer = LangChainExplainer()

# --- INPUT MODELS ---
class PasswordRequest(BaseModel):
    service: str
    username: str
    password: str

# --- ENDPOINTS ---

@app.get("/")
def read_root():
    return {"status": "Vault Active", "count": len(vault.vault)}

@app.get("/passwords")
def list_passwords():
    """Returns a list of all stored services (summary)."""
    # Return list of {service, username} (no passwords)
    return [
        {"service": p.service, "username": p.username} 
        for p in vault.vault.values()
    ]

@app.post("/passwords")
def add_password_entry(req: PasswordRequest):
    """Adds a new password to the vault and returns analysis."""
    # Check if exists (simple overwrite for now, or error?)
    # We overwrite to update password
    entry = vault.add_password(req.service, req.username, req.password)
    
    # Get analysis immediately
    analysis = vault.analyze_password(req.service)
    
    # Get LangChain Explanation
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

@app.delete("/passwords/{service}")
def delete_password_entry(service: str):
    """Deletes a password entry."""
    success = vault.delete_password(service)
    if not success:
        raise HTTPException(status_code=404, detail="Service not found")
    return {"message": f"Password for {service} deleted."}

@app.get("/passwords/{service}")
def get_password_details(service: str):
    """Retrieve details (decrypted) for a service."""
    entry = vault.vault.get(service)
    if not entry:
        raise HTTPException(status_code=404, detail="Service not found")
    
    # Decrypt
    decrypted = vault.encryption.decrypt_value(entry.encrypted_password)
    
    return {
        "service": entry.service,
        "username": entry.username,
        "password": decrypted, # Exposing decrypted for viewing
        "expiry_at": entry.expiry_at,
        "reuse_count": entry.reuse_count
    }

@app.get("/dashboard/stats")
def get_dashboard_stats():
    """Returns global stats for the dashboard."""
    upcoming = vault.get_upcoming_expiries()
    
    # General counters
    total_passwords = len(vault.vault)
    reused_passwords = sum(1 for p in vault.vault.values() if p.reuse_count > 1)
    weak_passwords = sum(1 for p in vault.vault.values() if p.strength_score < 50)
    
    return {
        "total_passwords": total_passwords,
        "reused_count": reused_passwords,
        "weak_count": weak_passwords,
        "upcoming_expiries": upcoming
    }

@app.get("/impact/{service}")
def get_breach_impact(service: str):
    """Returns the graph of services that would be compromised if this service is breached."""
    if service not in vault.vault:
        raise HTTPException(status_code=404, detail="Service not found")
        
    # Critical Links: Same password (from breach_graph)
    critical_impacted = list(vault.breach_graph.get(service, []))
    
    # Safe Links: Same username (from username_map)
    # We need to find the username first
    username = vault.vault[service].username
    all_same_user = vault.username_map.get(username, set())
    
    # Filter out self and any that are already in critical (prevent duplicates)
    safe_impacted = [
        s for s in all_same_user 
        if s != service and s not in vault.breach_graph.get(service, [])
    ]
    
    return {
        "service": service,
        "direct_impact_count": len(critical_impacted),
        "impacted_services": critical_impacted, # Retain old key for compatibility
        "critical_links": critical_impacted,
        "safe_links": safe_impacted
    }

@app.get("/analysis/report")
def get_full_security_report():
    """Generates a comprehensive security report for the entire vault."""
    return vault.generate_security_report()
