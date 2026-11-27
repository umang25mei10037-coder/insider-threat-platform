import os
import glob
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Image, Table, TableStyle, PageBreak, HRFlowable
)
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_header_footer(num_pages)
            super(NumberedCanvas, self).showPage()
        super(NumberedCanvas, self).save()

    def draw_header_footer(self, page_count):
        self.saveState()
        self.setFont("Helvetica-Bold", 8)
        self.setFillColor(colors.HexColor("#64748B"))

        # Header (pages > 1)
        if self._pageNumber > 1:
            self.drawString(36, 11 * inch - 26, "SENTINEL UBA v2.0 — MODERN SOC CONSOLE DEMONSTRATION MANUAL")
            self.drawRightString(8.5 * inch - 36, 11 * inch - 26, "RESTRICTED / SOC OPERATIONS")
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.6)
            self.line(36, 11 * inch - 30, 8.5 * inch - 36, 11 * inch - 30)

        # Footer (all pages)
        self.setStrokeColor(colors.HexColor("#E2E8F0"))
        self.setLineWidth(0.6)
        self.line(36, 32, 8.5 * inch - 36, 32)
        
        self.setFont("Helvetica", 8)
        self.drawString(36, 20, "Sentinel UBA: AI-Driven Insider Threat Detection & User Behavior Analytics (SOC Upgrade)")
        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(8.5 * inch - 36, 20, page_str)
        self.restoreState()


def get_latest_img(pattern):
    matches = glob.glob(pattern)
    if not matches:
        return None
    matches.sort(key=os.path.getmtime, reverse=True)
    return matches[0]


def build_pdf():
    brain_dir = r"C:\Users\user\.gemini\antigravity-ide\brain\4ecb1897-edfa-4535-a5df-f2132896cd47"
    out_docs = r"d:\project\INSIDERTHREAT_V2\insider-threat-platform\docs\Sentinel_UBA_Platform_Guide.pdf"
    out_brain = os.path.join(brain_dir, "Sentinel_UBA_Platform_Guide.pdf")

    printable_width = 540
    doc = SimpleDocTemplate(
        out_docs,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=38,
        bottomMargin=38,
    )

    title_style = ParagraphStyle(
        'DocTitle',
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor('#0F172A'),
        spaceAfter=4,
    )

    h1_style = ParagraphStyle(
        'SectionH1',
        fontName='Helvetica-Bold',
        fontSize=12.5,
        leading=16,
        textColor=colors.HexColor('#0F172A'),
        spaceBefore=12,
        spaceAfter=5,
        keepWithNext=True,
    )

    h2_style = ParagraphStyle(
        'SectionH2',
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#1E293B'),
        spaceBefore=8,
        spaceAfter=3,
        keepWithNext=True,
    )

    body_style = ParagraphStyle(
        'BodyDark',
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor('#334155'),
        spaceAfter=5,
    )

    bullet_style = ParagraphStyle(
        'BulletDark',
        fontName='Helvetica',
        fontSize=8.2,
        leading=11.5,
        textColor=colors.HexColor('#334155'),
        leftIndent=12,
        spaceAfter=3,
    )

    caption_style = ParagraphStyle(
        'Caption',
        fontName='Helvetica-Oblique',
        fontSize=7.8,
        leading=10,
        textColor=colors.HexColor('#64748B'),
        alignment=1,
        spaceBefore=3,
        spaceAfter=8,
    )

    story = []

    # Title Banner Block
    banner_data = [
        [
            Paragraph("<b>SENTINEL UBA (v2.0)</b><br/><font size=10 color='#2563EB'>Modern SOC & AI Security Operations Console</font>", title_style),
            Paragraph("<b>Executive Briefing & Evaluation Manual</b><br/><font size=8 color='#64748B'>University Capstone Demonstration<br/>FastAPI • React 18 • Isolation Forest</font>", ParagraphStyle('HRight', alignment=2, textColor=colors.HexColor('#0F172A')))
        ]
    ]
    banner_table = Table(banner_data, colWidths=[360, 180])
    banner_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(banner_table)
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#2563EB"), spaceAfter=8))

    # Executive Overview
    story.append(Paragraph("<b>1. Executive Summary & Core Security Story</b>", h1_style))
    story.append(Paragraph(
        "<b>Sentinel UBA</b> operates on an intuitive, end-to-end security pipeline: "
        "<b>LIVE TELEMETRY &rarr; BEHAVIORAL ANALYSIS &rarr; RISK DETECTION &rarr; ALERT &rarr; AI EXPLANATION &rarr; ANALYST ACTION</b>. "
        "Engineered with a restrained, dark navy/charcoal SOC console visual language, it delivers sub-second situational awareness "
        "without visual clutter or unnecessary gaming aesthetics.",
        body_style
    ))

    # Architecture Overview Table
    table_content = [
        [Paragraph("<b>Component</b>", body_style), Paragraph("<b>Technology</b>", body_style), Paragraph("<b>SOC Responsibility</b>", body_style)],
        [Paragraph("<b>Command Center</b>", body_style), Paragraph("React 18 + Recharts", body_style), Paragraph("5 KPI cards, Threat Pulse (92 Critical), annotated 7-day trajectory, live event stream", body_style)],
        [Paragraph("<b>Telemetry Channel</b>", body_style), Paragraph("FastAPI WebSocket (/ws/telemetry)", body_style), Paragraph("Real-time ingestion with pulse indicators ('SYSTEM LIVE' vs 'RECONNECTING')", body_style)],
        [Paragraph("<b>Baseline Engine</b>", body_style), Paragraph("Multi-Factor Risk Fusion", body_style), Paragraph("5-dimension baseline matrix comparing normal habits against actual telemetry deviations", body_style)],
        [Paragraph("<b>Investigation Mode</b>", body_style), Paragraph("Guided Threat Story Stepper", body_style), Paragraph("6-stage interactive walkthrough for presentation to university evaluators", body_style)],
        [Paragraph("<b>Explainable AI</b>", body_style), Paragraph("AI Risk Intelligence Service", body_style), Paragraph("Telemetry-grounded incident reports mapped to MITRE ATT&CK techniques (T1005, T1052)", body_style)],
        [Paragraph("<b>Employee Intranet</b>", body_style), Paragraph("Simulated Portal (/portal)", body_style), Paragraph("Corporate employee view with transparent 'Security Monitoring: Active' badge", body_style)],
    ]
    summary_table = Table(table_content, colWidths=[120, 150, 270])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#F1F5F9')),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
    ]))
    story.append(summary_table)
    story.append(Spacer(1, 8))

    # SECTION 2: Command Center Dashboard
    story.append(Paragraph("<b>2. Command Center Dashboard & Threat Pulse</b>", h1_style))
    story.append(Paragraph(
        "The Command Center (<code>/dashboard</code>) features a high-visibility <b>Threat Pulse</b> banner "
        "highlighting the organization's peak threat level (Score: <b>92 CRITICAL</b> on Subject U102), "
        "five top KPI cards (Total Users, Active Sessions, High Risk Users, Critical Alerts, Events Today), "
        "and a real-time event ticker updating via WebSockets.",
        body_style
    ))

    dash_img = get_latest_img(os.path.join(brain_dir, "command_center_final_*.png")) or get_latest_img(os.path.join(brain_dir, "dashboard_overview_*.png"))
    if dash_img and os.path.exists(dash_img):
        story.append(Image(dash_img, width=printable_width, height=printable_width * (440 / 960)))
        story.append(Paragraph("<b>Figure 1:</b> Modern Dark SOC Command Center featuring Threat Pulse (92 Critical), Top KPIs, 7-Day Trajectory, and Live Ingestion Stream.", caption_style))

    story.append(Paragraph("<b>Global Search & Filterable Risk Distribution:</b>", h2_style))
    story.append(Paragraph(
        "The header features a universal search supporting canonical identifiers (<code>U101</code>, <code>U102</code>), "
        "event classifications, and resource filenames. Additionally, the Risk Distribution donut is interactive: "
        "clicking the <b>Critical</b> tier filters the Top Threat Watchlist immediately.",
        body_style
    ))

    search_img = get_latest_img(os.path.join(brain_dir, "search_dropdown_u102_*.png"))
    if search_img and os.path.exists(search_img):
        story.append(Image(search_img, width=printable_width, height=printable_width * (360 / 960)))
        story.append(Paragraph("<b>Figure 2:</b> Global Search Bar resolving subject U102 and restricted security events in real time.", caption_style))

    story.append(PageBreak())

    # SECTION 3: User Detail & Baseline Comparison
    story.append(Paragraph("<b>3. User Detail & Behavioral Baseline Matrix (`/users/U102`)</b>", h1_style))
    story.append(Paragraph(
        "The deep-dive console for Subject <b>U102</b> resolves canonical employee metadata and contrasts "
        "normal historical baselines against today's actual telemetry measurements across 5 key dimensions.",
        body_style
    ))

    user_img = get_latest_img(os.path.join(brain_dir, "user_detail_u102_*.png"))
    if user_img and os.path.exists(user_img):
        story.append(Image(user_img, width=printable_width, height=printable_width * (460 / 960)))
        story.append(Paragraph("<b>Figure 3:</b> User Detail Screen with Behavioral Baseline Matrix and Escalation History Range Toggles.", caption_style))

    story.append(Paragraph("<b>Baseline Deviations & Attribution:</b>", h2_style))
    story.append(Paragraph("• <b>Primary Login Time:</b> Baseline 09:00 AM vs. Current 02:37 AM (<b>Abnormal / CRITICAL</b>).", bullet_style))
    story.append(Paragraph("• <b>Daily Files Accessed:</b> ~25 files/day vs. Current 347 files (<b>+1288% Deviation / CRITICAL</b>).", bullet_style))
    story.append(Paragraph("• <b>Data Transfer Volume:</b> ~10 MB/day vs. Current 1,200 MB (<b>+11,900% Deviation / CRITICAL</b>).", bullet_style))
    story.append(Paragraph("• <b>Sensitive Files:</b> 0 classified/day vs. Current 8 files (<b>+8 Restricted Access / HIGH</b>).", bullet_style))
    story.append(Paragraph("• <b>USB Peripheral Storage:</b> Disabled vs. 1 Drive Connected (<b>Unauthorized Flash Drive / CRITICAL</b>).", bullet_style))
    story.append(Paragraph("• <b>Risk Fusion Attribution:</b> Isolation Forest ML Anomaly 81%, Behavioral Drift 78%, Sensitive Access 10%, After-Hours 10%, USB 5%, Volume 5%.", bullet_style))
    story.append(Spacer(1, 8))

    # SECTION 4: Guided Threat Story Mode
    story.append(Paragraph("<b>4. Guided Threat Story Mode (Interactive Incident Stepper)</b>", h1_style))
    story.append(Paragraph(
        "Clicking <b>'Start Guided Investigation'</b> opens a 6-stage structured threat reconstruction designed "
        "expressly for evaluators. It steps through the exact sequence of events, evidence, and risk contributions.",
        body_style
    ))

    stage_img = get_latest_img(os.path.join(brain_dir, "threat_story_stage2_*.png")) or get_latest_img(os.path.join(brain_dir, "threat_story_stage1_*.png"))
    if stage_img and os.path.exists(stage_img):
        story.append(Image(stage_img, width=printable_width, height=printable_width * (420 / 960)))
        story.append(Paragraph("<b>Figure 4:</b> Guided Threat Story Walkthrough — Stage 2: Off-Hours Authentication and Behavioral Drift.", caption_style))

    story.append(PageBreak())

    # SECTION 5: Explainable AI & MITRE ATT&CK
    story.append(Paragraph("<b>5. Explainable AI Security Assessment & MITRE ATT&CK Mapping</b>", h1_style))
    story.append(Paragraph(
        "The AI Risk Intelligence report provides an evidence-grounded threat assessment with MITRE ATT&CK technique cards, "
        "actionable forensic investigation playbooks, and containment actions.",
        body_style
    ))

    ai_img = get_latest_img(os.path.join(brain_dir, "ai_intelligence_report_*.png"))
    if ai_img and os.path.exists(ai_img):
        story.append(Image(ai_img, width=printable_width, height=printable_width * (460 / 960)))
        story.append(Paragraph("<b>Figure 5:</b> Explainable AI Threat Report with MITRE ATT&CK Technique Cards (T1005, T1052, T1078).", caption_style))

    story.append(Paragraph("<b>Report Capabilities:</b>", h2_style))
    story.append(Paragraph("1. <b>Executive Summary:</b> High-level threat summary explaining multi-stage anomaly escalation.", bullet_style))
    story.append(Paragraph("2. <b>MITRE ATT&CK Cards:</b> <code>T1005</code> (Data from Local System), <code>T1052</code> (Exfiltration Over Physical Medium), <code>T1078</code> (Valid Accounts - Off-Hours).", bullet_style))
    story.append(Paragraph("3. <b>Forensic Playbook:</b> 4-step checklist: verify badge access, inspect USB hardware ID, revoke session tokens, and enforce step-up MFA.", bullet_style))
    story.append(Spacer(1, 8))

    # SECTION 6: Employee Portal & Synthetic Threat Injection
    story.append(Paragraph("<b>6. Corporate Employee Portal & Live Simulation Mode</b>", h1_style))
    story.append(Paragraph(
        "The Employee Portal (<code>/portal</code>) is styled as a clean corporate intranet (distinct from the dark SOC console), "
        "featuring a visible <b>'Security Monitoring: Active'</b> indicator. When documents are viewed or USB storage is plugged in, "
        "the Sentinel SDK transmits telemetry in real time.",
        body_style
    ))

    portal_img = get_latest_img(os.path.join(brain_dir, "employee_portal_page_*.png"))
    if portal_img and os.path.exists(portal_img):
        story.append(Image(portal_img, width=printable_width, height=printable_width * (420 / 960)))
        story.append(Paragraph("<b>Figure 6:</b> Corporate Employee Intranet with 'Security Monitoring: Active' badge and real-time SDK outbox.", caption_style))

    story.append(Spacer(1, 8))

    # SECTION 7: Presentation Checklist
    story.append(Paragraph("<b>7. Demonstration Walkthrough Checklist</b>", h1_style))
    demo_steps = [
        [Paragraph("<b>1. Overview</b>", body_style), Paragraph("Start on <code>/dashboard</code>: explain the dark SOC theme, 5 KPI cards, Threat Pulse (92 Critical), and live WebSocket stream.", body_style)],
        [Paragraph("<b>2. Search</b>", body_style), Paragraph("Type <code>U102</code> in the top search bar to show instant asset and user resolution.", body_style)],
        [Paragraph("<b>3. Donut Filter</b>", body_style), Paragraph("Click the <b>Critical</b> slice on the Risk Distribution donut to show dynamic table filtering, then click <b>Reset Filter</b>.", body_style)],
        [Paragraph("<b>4. User Deep-Dive</b>", body_style), Paragraph("Click <b>Investigate</b> for U102: highlight the 5-dimension baseline matrix with deviations (+1288%, +11900%, Off-hours).", body_style)],
        [Paragraph("<b>5. Guided Story</b>", body_style), Paragraph("Click <b>'Start Guided Investigation'</b> to step through the 6-stage threat story modal for evaluators.", body_style)],
        [Paragraph("<b>6. AI Report</b>", body_style), Paragraph("Click <b>'Generate AI Risk Report'</b>: show progressive loading and MITRE ATT&CK technique cards (T1005, T1052).", body_style)],
        [Paragraph("<b>7. Live Trigger</b>", body_style), Paragraph("Open <code>/portal</code> in another tab, click 'Plug in USB Flash Drive' & 'Download Project Zenith', and show the instant alert stream on the dashboard.", body_style)],
    ]
    demo_table = Table(demo_steps, colWidths=[110, 430])
    demo_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor('#F8FAFC')),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
    ]))
    story.append(demo_table)

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"PDF successfully generated at: {out_docs}")

    import shutil
    shutil.copy2(out_docs, out_brain)
    print(f"PDF copy saved to artifact dir: {out_brain}")

if __name__ == "__main__":
    build_pdf()
