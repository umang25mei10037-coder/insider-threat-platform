"""
Generates clean, academic-grade diagrams for the Sentinel UBA v2.0 Project Report.
Uses matplotlib with high DPI, crisp shapes, and clean light-themed enterprise aesthetics.
"""

import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from matplotlib.patches import FancyBboxPatch, ArrowStyle

OUT_DIR = r"d:\project\INSIDERTHREAT_V2\insider-threat-platform\docs\report_assets\diagrams"
os.makedirs(OUT_DIR, exist_ok=True)

plt.rcParams['font.sans-serif'] = 'DejaVu Sans'
plt.rcParams['font.family'] = 'sans-serif'

def save_fig(fig, filename):
    path = os.path.join(OUT_DIR, filename)
    fig.savefig(path, dpi=300, bbox_inches='tight', facecolor='#FFFFFF')
    plt.close(fig)
    print(f"Generated {filename}")

# ── 1. Overall System Architecture Diagram ────────────────────────────────────
def gen_architecture():
    fig, ax = plt.subplots(figsize=(11, 7.5))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    # Background canvas
    rect_main = FancyBboxPatch((2, 2), 96, 96, boxstyle="round,pad=1,rounding_size=2",
                               fc="#F8FAFC", ec="#CBD5E1", lw=1.5)
    ax.add_patch(rect_main)

    ax.text(50, 94, "SENTINEL UBA v2.0 — HIGH-LEVEL SYSTEM ARCHITECTURE",
            ha='center', va='center', fontsize=13, fontweight='bold', color='#0F172A')

    # Left: Employee Subsystem
    p_emp = FancyBboxPatch((5, 52), 40, 36, boxstyle="round,pad=1,rounding_size=1.5",
                           fc="#FFFFFF", ec="#2563EB", lw=2)
    ax.add_patch(p_emp)
    ax.text(25, 84, "EMPLOYEE INTERFACE TIER", ha='center', va='center',
            fontsize=10, fontweight='bold', color="#1E40AF")
    ax.text(25, 78, "• Corporate Portal (React 19 / TS)\n• Role: ROLE_EMPLOYEE\n• Restricted Corporate Documents\n• Project Zenith Classified Assets\n• Live Telemetry Event Generator",
            ha='center', va='center', fontsize=8.5, color="#334155")
    p_emp_out = FancyBboxPatch((8, 55), 34, 6, boxstyle="round,pad=0.5,rounding_size=1",
                               fc="#EFF6FF", ec="#93C5FD", lw=1.2)
    ax.add_patch(p_emp_out)
    ax.text(25, 58, "POST /api/v1/employee/telemetry", ha='center', va='center',
            fontsize=8, fontweight='bold', color="#1D4ED8", family='monospace')

    # Right: SOC Subsystem
    p_soc = FancyBboxPatch((55, 52), 40, 36, boxstyle="round,pad=1,rounding_size=1.5",
                           fc="#FFFFFF", ec="#0284C7", lw=2)
    ax.add_patch(p_soc)
    ax.text(75, 84, "SECURITY OPERATIONS CENTER (SOC) TIER", ha='center', va='center',
            fontsize=10, fontweight='bold', color="#0369A1")
    ax.text(75, 78, "• Operator Console (React 19 / TS)\n• Role: ROLE_ADMIN / ROLE_SOC_ANALYST\n• Real-Time Threat Pulse HUD\n• User Investigation Workflow (01–06)\n• 6-Stage Attack Simulation Engine",
            ha='center', va='center', fontsize=8.5, color="#334155")
    p_soc_in = FancyBboxPatch((58, 55), 34, 6, boxstyle="round,pad=0.5,rounding_size=1",
                              fc="#F0F9FF", ec="#BAE6FD", lw=1.2)
    ax.add_patch(p_soc_in)
    ax.text(75, 58, "WebSocket: /ws/telemetry & REST APIs", ha='center', va='center',
            fontsize=8, fontweight='bold', color="#0284C7", family='monospace')

    # Center Middle: FastAPI Gateway & Security
    p_api = FancyBboxPatch((20, 36), 60, 11, boxstyle="round,pad=1,rounding_size=1.5",
                           fc="#FFFFFF", ec="#475569", lw=2)
    ax.add_patch(p_api)
    ax.text(50, 43, "BACKEND CORE ENGINE (FastAPI / Python 3.11+)",
            ha='center', va='center', fontsize=10.5, fontweight='bold', color="#0F172A")
    ax.text(50, 39, "PyJWT Authentication • Role-Based Access Control • Anti-Spoofing Guard • Event Ingestion",
            ha='center', va='center', fontsize=8, color="#475569")

    # Arrows from tiers to API
    ax.annotate('', xy=(30, 47), xytext=(25, 52),
                arrowprops=dict(arrowstyle="-|>", color="#2563EB", lw=2))
    ax.annotate('', xy=(70, 52), xytext=(65, 47),
                arrowprops=dict(arrowstyle="<|-", color="#0284C7", lw=2))

    # Bottom Left: Relational Store
    p_db = FancyBboxPatch((5, 7), 26, 23, boxstyle="round,pad=1,rounding_size=1.5",
                          fc="#FFFFFF", ec="#059669", lw=1.8)
    ax.add_patch(p_db)
    ax.text(18, 26, "DATA PERSISTENCE", ha='center', va='center',
            fontsize=9.5, fontweight='bold', color="#047857")
    ax.text(18, 17, "• SQLite Engine\n• SQLAlchemy ORM\n• Users & Baselines\n• Telemetry Logs\n• Security Alerts",
            ha='center', va='center', fontsize=8, color="#334155")

    # Bottom Center: ML Engine
    p_ml = FancyBboxPatch((37, 7), 26, 23, boxstyle="round,pad=1,rounding_size=1.5",
                          fc="#FFFFFF", ec="#7C3AED", lw=1.8)
    ax.add_patch(p_ml)
    ax.text(50, 26, "ML ANOMALY ENGINE", ha='center', va='center',
            fontsize=9.5, fontweight='bold', color="#6D28D9")
    ax.text(50, 17, "• Isolation Forest\n• 200 Decision Trees\n• Contamination: 0.05\n• 6D Feature Vector\n• Model Serialization",
            ha='center', va='center', fontsize=8, color="#334155")

    # Bottom Right: Risk Fusion & AI
    p_rf = FancyBboxPatch((69, 7), 26, 23, boxstyle="round,pad=1,rounding_size=1.5",
                          fc="#FFFFFF", ec="#DC2626", lw=1.8)
    ax.add_patch(p_rf)
    ax.text(82, 26, "RISK FUSION & AI", ha='center', va='center',
            fontsize=9.5, fontweight='bold', color="#B91C1C")
    ax.text(82, 17, "• Multi-Factor Fusion\n• Weighted Multipliers\n• Alert Threshold (>=80)\n• AI Assessment Engine\n• MITRE Alignment",
            ha='center', va='center', fontsize=8, color="#334155")

    # Inter-tier arrows
    ax.annotate('', xy=(18, 30), xytext=(35, 36),
                arrowprops=dict(arrowstyle="-|>", color="#059669", lw=1.8))
    ax.annotate('', xy=(50, 30), xytext=(50, 36),
                arrowprops=dict(arrowstyle="-|>", color="#7C3AED", lw=1.8))
    ax.annotate('', xy=(82, 30), xytext=(65, 36),
                arrowprops=dict(arrowstyle="-|>", color="#DC2626", lw=1.8))

    save_fig(fig, "architecture_diagram.png")

# ── 2. End-to-End Workflow Diagram ────────────────────────────────────────────
def gen_workflow():
    fig, ax = plt.subplots(figsize=(10.5, 7.5))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    rect = FancyBboxPatch((2, 2), 96, 96, boxstyle="round,pad=1,rounding_size=2",
                          fc="#FFFFFF", ec="#E2E8F0", lw=1.5)
    ax.add_patch(rect)
    ax.text(50, 95, "SENTINEL UBA v2.0 — END-TO-END DETECTION & MITIGATION WORKFLOW",
            ha='center', va='center', fontsize=12, fontweight='bold', color='#0F172A')

    steps = [
        ("1. Employee Login", "Staff authenticates via Corporate Intranet", "#2563EB", (15, 80)),
        ("2. Corporate Actions", "Document view, sensitive query, peripheral mount", "#2563EB", (50, 80)),
        ("3. Telemetry Egress", "HTTP JSON payload sent to backend API", "#2563EB", (85, 80)),
        ("4. Ingestion & Audit", "Token validation, DB storage, anti-spoof check", "#059669", (85, 52)),
        ("5. Feature Vector Extraction", "Rolling aggregation across 6 behavioral metrics", "#7C3AED", (50, 52)),
        ("6. Isolation Forest Scoring", "Path-length outlier evaluation (0.0 to 1.0)", "#7C3AED", (15, 52)),
        ("7. Multi-Factor Risk Fusion", "Bayesian synthesis with heuristic multipliers", "#DC2626", (15, 22)),
        ("8. WebSocket Alert Broadcast", "Real-time dispatch to connected SOC analysts", "#0284C7", (50, 22)),
        ("9. SOC Incident Triage", "6-Step investigation & AI-assisted assessment", "#B91C1C", (85, 22)),
    ]

    for title, desc, color, (x, y) in steps:
        p = FancyBboxPatch((x-14, y-8), 28, 16, boxstyle="round,pad=0.8,rounding_size=1.2",
                           fc="#FFFFFF", ec=color, lw=2)
        ax.add_patch(p)
        ax.text(x, y+3, title, ha='center', va='center', fontsize=8.5, fontweight='bold', color=color)
        ax.text(x, y-3, desc, ha='center', va='center', fontsize=7, color="#475569", wrap=True)

    # Connections
    arrows = [
        ((29, 80), (36, 80)),
        ((64, 80), (71, 80)),
        ((85, 72), (85, 60)),
        ((71, 52), (64, 52)),
        ((36, 52), (29, 52)),
        ((15, 44), (15, 30)),
        ((29, 22), (36, 22)),
        ((64, 22), (71, 22)),
    ]
    for (x1, y1), (x2, y2) in arrows:
        ax.annotate('', xy=(x2, y2), xytext=(x1, y1),
                    arrowprops=dict(arrowstyle="-|>", color="#64748B", lw=2))

    save_fig(fig, "workflow_diagram.png")

# ── 3. Risk Fusion Weighting Breakdown ─────────────────────────────────────────
def gen_risk_fusion():
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(11, 5.5))
    fig.patch.set_facecolor('#FFFFFF')

    # Pie Chart
    labels = [
        'Isolation Forest Anomaly\n(50%)',
        'Behavioral Drift\n(20%)',
        'Sensitive File Access\n(10%)',
        'After-Hours Access\n(10%)',
        'USB Activity\n(5%)',
        'Data Transfer Volume\n(5%)'
    ]
    weights = [50, 20, 10, 10, 5, 5]
    colors_list = ['#2563EB', '#0284C7', '#DC2626', '#D97706', '#7C3AED', '#059669']

    wedges, texts, autotexts = ax1.pie(
        weights, labels=labels, autopct='%1.0f%%', startangle=140,
        colors=colors_list, pctdistance=0.75,
        textprops=dict(color="#1E293B", fontsize=8, fontweight='bold')
    )
    for at in autotexts:
        at.set_color('#FFFFFF')
        at.set_fontsize(9)
    ax1.set_title("Risk Fusion Formula Weight Allocation", fontsize=11, fontweight='bold', color="#0F172A", pad=15)

    # Formula Box
    ax2.axis('off')
    formula_text = (
        "MULTI-FACTOR RISK FUSION FORMULA\n"
        "──────────────────────────────────────────────\n\n"
        "Risk Score = ∑ (wᵢ × Fᵢ) × 100\n\n"
        "Where Components and Weights (wᵢ) are:\n\n"
        "  1. w₁ = 0.50  Isolation Forest Unsupervised Score\n"
        "  2. w₂ = 0.20  User Baseline Drift Metric\n"
        "  3. w₃ = 0.10  Classified / Sensitive File Indicator\n"
        "  4. w₄ = 0.10  After-Hours Temporal Flag\n"
        "  5. w₅ = 0.05  Removable USB Storage Insertion\n"
        "  6. w₆ = 0.05  Bulk Data Exfiltration Volume\n\n"
        "Severity Classification Thresholds:\n"
        "  • 00 – 29 : LOW (Nominal Baseline)\n"
        "  • 30 – 59 : MEDIUM (Elevated Watchlist)\n"
        "  • 60 – 79 : HIGH (Suspicious Anomaly)\n"
        "  • 80 – 100: CRITICAL (Automated SOC Incident Alert)"
    )
    ax2.text(0.05, 0.5, formula_text, fontsize=9.5, family='monospace',
             color="#0F172A", va='center', bbox=dict(boxstyle="round,pad=1", fc="#F8FAFC", ec="#CBD5E1", lw=1.5))

    save_fig(fig, "risk_fusion_diagram.png")

# ── 4. Use Case Diagram ───────────────────────────────────────────────────────
def gen_use_case():
    fig, ax = plt.subplots(figsize=(10, 7.5))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    # System Boundary
    boundary = FancyBboxPatch((28, 5), 44, 90, boxstyle="square,pad=1", fc="#F8FAFC", ec="#94A3B8", lw=1.5)
    ax.add_patch(boundary)
    ax.text(50, 92, "«System» Sentinel UBA v2.0 Platform", ha='center', va='center', fontsize=11, fontweight='bold', color="#1E293B")

    # Actor: Employee
    ax.text(14, 75, "EMPLOYEE\n(Actor)", ha='center', va='center', fontsize=10, fontweight='bold', color="#2563EB")
    ax.plot(14, 82, 'o', ms=16, color="#2563EB")
    ax.plot([14, 14], [74, 66], '-', lw=3, color="#2563EB")
    ax.plot([8, 20], [70, 70], '-', lw=3, color="#2563EB")
    ax.plot([14, 8], [66, 58], '-', lw=3, color="#2563EB")
    ax.plot([14, 20], [66, 58], '-', lw=3, color="#2563EB")

    # Actor: SOC Analyst
    ax.text(86, 45, "SOC ANALYST /\nADMINISTRATOR\n(Actor)", ha='center', va='center', fontsize=10, fontweight='bold', color="#DC2626")
    ax.plot(86, 55, 'o', ms=16, color="#DC2626")
    ax.plot([86, 86], [47, 39], '-', lw=3, color="#DC2626")
    ax.plot([80, 92], [43, 43], '-', lw=3, color="#DC2626")
    ax.plot([86, 80], [39, 31], '-', lw=3, color="#DC2626")
    ax.plot([86, 92], [39, 31], '-', lw=3, color="#DC2626")

    # Employee Use Cases
    emp_ucs = [
        ("Authenticate into Intranet", 82),
        ("Browse Documents & Resources", 72),
        ("Trigger Telemetry (Download/View)", 62),
        ("Inspect Personal Activity History", 52)
    ]
    for uc, y in emp_ucs:
        p = FancyBboxPatch((32, y-3.5), 36, 7, boxstyle="round,pad=0.5,rounding_size=3.5", fc="#FFFFFF", ec="#2563EB", lw=1.5)
        ax.add_patch(p)
        ax.text(50, y, uc, ha='center', va='center', fontsize=8.5, color="#1E293B", fontweight='bold')
        ax.plot([18, 32], [68, y], '--', color="#2563EB", lw=1.2)

    # SOC Use Cases
    soc_ucs = [
        ("Monitor Threat Pulse & KPIs", 42),
        ("Investigate High-Risk Employee (01-06)", 32),
        ("Replay Attack Scenario Simulation", 22),
        ("Generate AI Risk Assessment Report", 12)
    ]
    for uc, y in soc_ucs:
        p = FancyBboxPatch((32, y-3.5), 36, 7, boxstyle="round,pad=0.5,rounding_size=3.5", fc="#FFFFFF", ec="#DC2626", lw=1.5)
        ax.add_patch(p)
        ax.text(50, y, uc, ha='center', va='center', fontsize=8.5, color="#1E293B", fontweight='bold')
        ax.plot([82, 68], [42, y], '--', color="#DC2626", lw=1.2)

    save_fig(fig, "use_case_diagram.png")

# ── 5. Sequence Diagram ───────────────────────────────────────────────────────
def gen_sequence():
    fig, ax = plt.subplots(figsize=(11, 7.5))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    ax.text(50, 96, "SEQUENCE DIAGRAM: EMPLOYEE TELEMETRY TO SOC ALERT DISPATCH",
            ha='center', va='center', fontsize=12, fontweight='bold', color="#0F172A")

    lifelines = [
        ("Employee", 10),
        ("Employee Portal", 28),
        ("FastAPI Backend", 48),
        ("ML & Risk Engine", 68),
        ("SOC Console", 90),
    ]

    for name, x in lifelines:
        p = FancyBboxPatch((x-8, 88), 16, 5, boxstyle="round,pad=0.3,rounding_size=1", fc="#F1F5F9", ec="#475569", lw=1.5)
        ax.add_patch(p)
        ax.text(x, 90.5, name, ha='center', va='center', fontsize=8, fontweight='bold', color="#0F172A")
        ax.plot([x, x], [88, 10], ':', color="#94A3B8", lw=1.5)

    seq_messages = [
        (10, 28, 82, "1: Access classified 'Project Zenith'"),
        (28, 48, 74, "2: POST /api/v1/employee/telemetry (JWT)"),
        (48, 68, 66, "3: Extract feature vector [files, time, usb...]"),
        (68, 68, 58, "4: Isolation Forest & Risk Fusion (Score=92)"),
        (68, 48, 50, "5: Return Threat Alert Record (CRITICAL)"),
        (48, 90, 42, "6: WebSocket Broadcast (/ws/telemetry)"),
        (90, 90, 34, "7: Threat Pulse UI Updates Target U102"),
        (90, 48, 26, "8: Analyst requests /users/U102/profile"),
        (48, 90, 18, "9: Stream AI Assessment & Evidence Dossier")
    ]

    for x1, x2, y, msg in seq_messages:
        if x1 == x2:  # Self message
            ax.annotate('', xy=(x1, y-4), xytext=(x1+6, y),
                        arrowprops=dict(arrowstyle="->", color="#7C3AED", lw=1.5))
            ax.plot([x1, x1+6], [y, y], '-', color="#7C3AED", lw=1.5)
            ax.text(x1+8, y-2, msg, fontsize=7.5, color="#5B21B6", fontweight='bold')
        else:
            ax.annotate('', xy=(x2, y), xytext=(x1, y),
                        arrowprops=dict(arrowstyle="-|>", color="#2563EB", lw=1.5))
            ax.text((x1+x2)/2, y+1.8, msg, ha='center', va='bottom', fontsize=7.5, color="#1E293B", fontweight='bold')

    save_fig(fig, "sequence_diagram.png")

# ── 6. Simulation Progression Diagram ─────────────────────────────────────────
def gen_simulation():
    fig, ax = plt.subplots(figsize=(10.5, 6))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')

    ax.text(50, 94, "SCRIPTED INSIDER THREAT ATTACK PROGRESSION (U102 SIMULATION)",
            ha='center', va='center', fontsize=12, fontweight='bold', color="#0F172A")

    stages = [
        ("STAGE 1", "Suspicious Login\n(02:37 AM)", 18, "LOW", "#16A34A", 10),
        ("STAGE 2", "Mass File Query\n(347 files)", 42, "MEDIUM", "#D97706", 26),
        ("STAGE 3", "Sensitive Access\n(Project Zenith)", 61, "HIGH", "#EA580C", 42),
        ("STAGE 4", "USB Attached\n(SanDisk 128GB)", 75, "HIGH", "#EA580C", 58),
        ("STAGE 5", "Bulk Exfiltration\n(1.2 GB Egress)", 88, "CRITICAL", "#DC2626", 74),
        ("STAGE 6", "Incident Confirmed\n(SOC Alert)", 92, "CRITICAL", "#B91C1C", 90),
    ]

    for st_num, title, score, tier, col, x in stages:
        p = FancyBboxPatch((x-6.5, 30), 13, 50, boxstyle="round,pad=0.8,rounding_size=1.2",
                           fc="#FFFFFF", ec=col, lw=2)
        ax.add_patch(p)
        ax.text(x, 75, st_num, ha='center', va='center', fontsize=9, fontweight='bold', color=col)
        ax.text(x, 65, title, ha='center', va='center', fontsize=7.5, color="#334155")
        
        # Risk score badge
        p_score = FancyBboxPatch((x-4.5, 42), 9, 8, boxstyle="round,pad=0.3,rounding_size=1",
                                 fc=f"{col}15", ec=col, lw=1)
        ax.add_patch(p_score)
        ax.text(x, 46, f"{score}/100", ha='center', va='center', fontsize=9, fontweight='bold', color=col)
        ax.text(x, 35, tier, ha='center', va='center', fontsize=7.5, fontweight='bold', color=col)

    # Progress arrows
    for i in range(len(stages)-1):
        x1 = stages[i][5] + 6.5
        x2 = stages[i+1][5] - 6.5
        ax.annotate('', xy=(x2, 55), xytext=(x1, 55),
                    arrowprops=dict(arrowstyle="-|>", color="#94A3B8", lw=2))

    # Summary callout
    p_box = FancyBboxPatch((5, 6), 90, 16, boxstyle="round,pad=1,rounding_size=1", fc="#F8FAFC", ec="#E2E8F0", lw=1.5)
    ax.add_patch(p_box)
    ax.text(50, 14, "Key Evaluator Demonstration Metric: Risk dynamically escalates from baseline 18 to critical 92\nDemonstrating Isolation Forest detection, behavioral drift weighting, and real-time WebSocket SOC triage.",
            ha='center', va='center', fontsize=8.5, color="#1E293B")

    save_fig(fig, "simulation_progression.png")

if __name__ == '__main__':
    gen_architecture()
    gen_workflow()
    gen_risk_fusion()
    gen_use_case()
    gen_sequence()
    gen_simulation()
    print("All diagrams generated successfully.")
