"""
Appends remaining diagrams: DFD, Auth workflow, ML detection pipeline, SOC investigation workflow.
"""
import os
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

OUT_DIR = r"d:\project\INSIDERTHREAT_V2\insider-threat-platform\docs\report_assets\diagrams"

def save_fig(fig, filename):
    path = os.path.join(OUT_DIR, filename)
    fig.savefig(path, dpi=300, bbox_inches='tight', facecolor='#FFFFFF')
    plt.close(fig)
    print(f"Generated {filename}")

# ── 7. Data Flow Diagram (Level 1 DFD) ─────────────────────────────────────────
def gen_dfd():
    fig, ax = plt.subplots(figsize=(10.5, 7.5))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    ax.text(50, 95, "DATA FLOW DIAGRAM (LEVEL-1 DFD) — SENTINEL UBA v2.0",
            ha='center', va='center', fontsize=12, fontweight='bold', color="#0F172A")

    # External Entities
    ax.text(12, 75, "EMPLOYEE\n(External Entity)", ha='center', va='center',
            fontsize=8.5, fontweight='bold', color="#1E3A8A",
            bbox=dict(boxstyle="square,pad=0.8", fc="#EFF6FF", ec="#2563EB", lw=2))

    ax.text(88, 75, "SOC ANALYST\n(External Entity)", ha='center', va='center',
            fontsize=8.5, fontweight='bold', color="#991B1B",
            bbox=dict(boxstyle="square,pad=0.8", fc="#FEF2F2", ec="#DC2626", lw=2))

    # Process 1.0: Ingestion
    p1 = FancyBboxPatch((35, 68), 30, 14, boxstyle="round,pad=0.8,rounding_size=2", fc="#FFFFFF", ec="#0284C7", lw=1.8)
    ax.add_patch(p1)
    ax.text(50, 77, "1.0 Telemetry Ingestion", ha='center', va='center', fontsize=9, fontweight='bold', color="#0369A1")
    ax.text(50, 72, "Validates JWT & records raw event", ha='center', va='center', fontsize=7.5, color="#475569")

    # Process 2.0: Feature Extraction & ML
    p2 = FancyBboxPatch((35, 42), 30, 14, boxstyle="round,pad=0.8,rounding_size=2", fc="#FFFFFF", ec="#7C3AED", lw=1.8)
    ax.add_patch(p2)
    ax.text(50, 51, "2.0 ML Anomaly Scoring", ha='center', va='center', fontsize=9, fontweight='bold', color="#6D28D9")
    ax.text(50, 46, "6D Feature vector -> Isolation Forest", ha='center', va='center', fontsize=7.5, color="#475569")

    # Process 3.0: Risk Fusion & Alerts
    p3 = FancyBboxPatch((35, 16), 30, 14, boxstyle="round,pad=0.8,rounding_size=2", fc="#FFFFFF", ec="#DC2626", lw=1.8)
    ax.add_patch(p3)
    ax.text(50, 25, "3.0 Risk Fusion & Alerting", ha='center', va='center', fontsize=9, fontweight='bold', color="#B91C1C")
    ax.text(50, 20, "Synthesizes score -> Dispatches alert", ha='center', va='center', fontsize=7.5, color="#475569")

    # Data Store D1: Activity Database
    ax.text(12, 35, "D1: Activity Store\n(SQLite / SQLAlchemy)", ha='center', va='center',
            fontsize=8, fontweight='bold', color="#047857",
            bbox=dict(boxstyle="round,pad=0.6", fc="#F0FDF4", ec="#059669", lw=1.5))

    # Data Store D2: Alerts Store
    ax.text(88, 35, "D2: Security Alerts\n(SQLite / SQLAlchemy)", ha='center', va='center',
            fontsize=8, fontweight='bold', color="#B91C1C",
            bbox=dict(boxstyle="round,pad=0.6", fc="#FEF2F2", ec="#DC2626", lw=1.5))

    # Flows
    ax.annotate("Activity Payload", xy=(35, 75), xytext=(22, 75),
                arrowprops=dict(arrowstyle="-|>", color="#2563EB", lw=1.5), fontsize=7.5, color="#1E3A8A")
    ax.annotate("Store Event", xy=(18, 43), xytext=(35, 70),
                arrowprops=dict(arrowstyle="-|>", color="#059669", lw=1.5), fontsize=7.5, color="#047857")
    ax.annotate("Query History", xy=(35, 48), xytext=(20, 39),
                arrowprops=dict(arrowstyle="-|>", color="#7C3AED", lw=1.5), fontsize=7.5, color="#6D28D9")
    ax.annotate("Anomaly Score", xy=(50, 30), xytext=(50, 42),
                arrowprops=dict(arrowstyle="-|>", color="#7C3AED", lw=1.5), fontsize=7.5, color="#6D28D9")
    ax.annotate("Log Alert", xy=(80, 32), xytext=(65, 23),
                arrowprops=dict(arrowstyle="-|>", color="#DC2626", lw=1.5), fontsize=7.5, color="#B91C1C")
    ax.annotate("WebSocket Push", xy=(80, 70), xytext=(65, 27),
                arrowprops=dict(arrowstyle="-|>", color="#DC2626", lw=1.5), fontsize=7.5, color="#B91C1C")
    ax.annotate("Query Triage", xy=(75, 40), xytext=(88, 68),
                arrowprops=dict(arrowstyle="-|>", color="#475569", lw=1.5), fontsize=7.5, color="#334155")

    save_fig(fig, "data_flow_diagram.png")

# ── 8. Authentication & RBAC Workflow ─────────────────────────────────────────
def gen_auth_workflow():
    fig, ax = plt.subplots(figsize=(10, 6))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    ax.text(50, 94, "AUTHENTICATION & ROLE-BASED ACCESS CONTROL (RBAC) WORKFLOW",
            ha='center', va='center', fontsize=11.5, fontweight='bold', color="#0F172A")

    nodes = [
        ("User Credentials Submitted", "(Username + Password via HTTPS)", 50, 80, "#475569"),
        ("Bcrypt Hash Verification", "app/services/user_service.py", 50, 64, "#0284C7"),
        ("JWT Access Token Minted", "Signed with HS256 algorithm & embedded Role", 50, 48, "#7C3AED"),
    ]

    for title, sub, x, y, col in nodes:
        p = FancyBboxPatch((x-22, y-5), 44, 10, boxstyle="round,pad=0.5,rounding_size=1", fc="#FFFFFF", ec=col, lw=1.8)
        ax.add_patch(p)
        ax.text(x, y+1.5, title, ha='center', va='center', fontsize=8.5, fontweight='bold', color=col)
        ax.text(x, y-2, sub, ha='center', va='center', fontsize=7, color="#64748B")

    ax.annotate('', xy=(50, 71), xytext=(50, 75), arrowprops=dict(arrowstyle="-|>", color="#64748B", lw=1.5))
    ax.annotate('', xy=(50, 55), xytext=(50, 59), arrowprops=dict(arrowstyle="-|>", color="#64748B", lw=1.5))

    # Branching
    p_emp = FancyBboxPatch((8, 16), 38, 18, boxstyle="round,pad=0.8,rounding_size=1.2", fc="#EFF6FF", ec="#2563EB", lw=2)
    ax.add_patch(p_emp)
    ax.text(27, 29, "ROLE_EMPLOYEE", ha='center', va='center', fontsize=9.5, fontweight='bold', color="#1D4ED8")
    ax.text(27, 21, "• Routed to /employee/dashboard\n• Anti-Spoofing: Identity strictly bound to user_id\n• Prohibited from SOC endpoints (HTTP 403)",
            ha='center', va='center', fontsize=7.5, color="#1E3A8A")

    p_soc = FancyBboxPatch((54, 16), 38, 18, boxstyle="round,pad=0.8,rounding_size=1.2", fc="#FEF2F2", ec="#DC2626", lw=2)
    ax.add_patch(p_soc)
    ax.text(73, 29, "ROLE_SOC_ANALYST / ROLE_ADMIN", ha='center', va='center', fontsize=9.5, fontweight='bold', color="#B91C1C")
    ax.text(73, 21, "• Routed to /dashboard Command Center\n• Full access to ML models & threat scores\n• User investigation dossier & reports",
            ha='center', va='center', fontsize=7.5, color="#991B1B")

    ax.annotate('if role == "ROLE_EMPLOYEE"', xy=(27, 36), xytext=(45, 43),
                arrowprops=dict(arrowstyle="-|>", color="#2563EB", lw=1.8), fontsize=8, color="#1D4ED8", fontweight='bold')
    ax.annotate('if role in [ADMIN, SOC]', xy=(73, 36), xytext=(55, 43),
                arrowprops=dict(arrowstyle="-|>", color="#DC2626", lw=1.8), fontsize=8, color="#B91C1C", fontweight='bold')

    save_fig(fig, "auth_workflow.png")

# ── 9. ML Detection Pipeline ──────────────────────────────────────────────────
def gen_ml_pipeline():
    fig, ax = plt.subplots(figsize=(10.5, 6))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    ax.text(50, 94, "MACHINE LEARNING DETECTION & FEATURE VECTOR SPECIFICATION",
            ha='center', va='center', fontsize=11.5, fontweight='bold', color="#0F172A")

    features = [
        ("F1: files_accessed", "Files read/queried in rolling window (mean: ~25, std: 8)"),
        ("F2: login_hour", "Authentication time in 24h format (normal: 09:00 - 18:00)"),
        ("F3: sensitive_files", "Classified 'Project Zenith' resource reads (normal: 0-2)"),
        ("F4: data_transfer_mb", "Payload size transferred across egress (baseline: <50MB)"),
        ("F5: usb_activity", "Binary flag (1/0) indicating unauthorized hardware connection"),
        ("F6: after_hours", "Binary flag (1/0) for timestamps between 22:00 and 06:00")
    ]

    p_feat = FancyBboxPatch((5, 25), 42, 60, boxstyle="round,pad=1,rounding_size=1.5", fc="#F8FAFC", ec="#2563EB", lw=2)
    ax.add_patch(p_feat)
    ax.text(26, 80, "6D FEATURE VECTOR [X]", ha='center', va='center', fontsize=10, fontweight='bold', color="#1E40AF")

    for i, (fname, fdesc) in enumerate(features):
        y = 72 - i * 8.5
        ax.text(8, y, fname, fontsize=8, fontweight='bold', color="#0F172A")
        ax.text(8, y-3, fdesc, fontsize=6.8, color="#64748B")

    # Arrow to Model
    ax.annotate('', xy=(53, 55), xytext=(48, 55), arrowprops=dict(arrowstyle="-|>", color="#7C3AED", lw=2.5))

    p_model = FancyBboxPatch((54, 35), 41, 40, boxstyle="round,pad=1,rounding_size=1.5", fc="#FAF5FF", ec="#7C3AED", lw=2)
    ax.add_patch(p_model)
    ax.text(74.5, 70, "ISOLATION FOREST MODEL", ha='center', va='center', fontsize=10, fontweight='bold', color="#6D28D9")
    ax.text(74.5, 54, "• n_estimators = 200\n• contamination = 0.05\n• Unsupervised path length isolation\n• Output: s(x, n) = 2^(-E(h(x)) / c(n))\n• Normalized Anomaly Score: [0.0 - 1.0]",
            ha='center', va='center', fontsize=8, color="#334155")

    # Arrow to output
    p_out = FancyBboxPatch((54, 10), 41, 16, boxstyle="round,pad=0.8,rounding_size=1", fc="#EFF6FF", ec="#0284C7", lw=1.8)
    ax.add_patch(p_out)
    ax.text(74.5, 20, "ANOMALY SCORE DISPATCH", ha='center', va='center', fontsize=9, fontweight='bold', color="#0369A1")
    ax.text(74.5, 14, "Feeds directly into Multi-Factor Risk Fusion Engine (50% weight)", ha='center', va='center', fontsize=7.5, color="#1E293B")

    ax.annotate('', xy=(74.5, 28), xytext=(74.5, 35), arrowprops=dict(arrowstyle="-|>", color="#0284C7", lw=2))

    save_fig(fig, "ml_detection_pipeline.png")

# ── 10. SOC Investigation Workflow ────────────────────────────────────────────
def gen_soc_investigation():
    fig, ax = plt.subplots(figsize=(10.5, 6))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    ax.text(50, 94, "SOC ANALYST 6-STAGE INVESTIGATION WORKFLOW (01–06 TABS)",
            ha='center', va='center', fontsize=11.5, fontweight='bold', color="#0F172A")

    tabs = [
        ("01 Overview", "Employee identity, department, role, clearance, overall risk gauge", "#2563EB", 10),
        ("02 Behavior", "Normal baseline vs current behavior table with variance percentage", "#0284C7", 26),
        ("03 Alerts", "Historical & pending alerts table with status, risk, and timestamps", "#D97706", 42),
        ("04 Timeline", "Chronological audit events with risk score milestone markers", "#7C3AED", 58),
        ("05 Risk Analysis", "Factor breakdown weighting: Anomaly, Drift, Files, USB, Egress", "#EA580C", 74),
        ("06 AI Assessment", "Structured executive incident dossier & actionable mitigation steps", "#DC2626", 90),
    ]

    for title, desc, col, x in tabs:
        p = FancyBboxPatch((x-6.5, 25), 13, 56, boxstyle="round,pad=0.8,rounding_size=1.2", fc="#FFFFFF", ec=col, lw=2)
        ax.add_patch(p)
        ax.text(x, 74, title, ha='center', va='center', fontsize=8.5, fontweight='bold', color=col)
        ax.text(x, 50, desc, ha='center', va='center', fontsize=7, color="#334155")
        
        step_p = FancyBboxPatch((x-3, 30), 6, 6, boxstyle="round,pad=0.2,rounding_size=0.8", fc=f"{col}15", ec=col, lw=1)
        ax.add_patch(step_p)
        ax.text(x, 33, "TAB", ha='center', va='center', fontsize=6.5, fontweight='bold', color=col)

    for i in range(len(tabs)-1):
        x1 = tabs[i][3] + 6.5
        x2 = tabs[i+1][3] - 6.5
        ax.annotate('', xy=(x2, 55), xytext=(x1, 55), arrowprops=dict(arrowstyle="-|>", color="#94A3B8", lw=2))

    save_fig(fig, "soc_investigation_flow.png")

if __name__ == '__main__':
    gen_dfd()
    gen_auth_workflow()
    gen_ml_pipeline()
    gen_soc_investigation()
    print("All additional diagrams generated successfully.")
