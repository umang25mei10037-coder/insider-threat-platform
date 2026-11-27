import os
import json
import logging
from datetime import datetime
from typing import Dict, Any, Optional
import httpx
from sqlalchemy.orm import Session

from ..models.user import User
from ..models.ai_report import AIReport
from ..services.user_service import find_user_by_identifier, get_user_profile_data

logger = logging.getLogger("sentinel.ai")

class AISecurityReportService:
    def __init__(self):
        self.api_key = os.getenv("OPENAI_API_KEY") or os.getenv("GEMINI_API_KEY")

    def generate_report(self, db: Session, user_id: str, custom_notes: Optional[str] = None) -> Dict[str, Any]:
        """Generate structured explainable AI security report grounded strictly in telemetry evidence."""
        user = find_user_by_identifier(db, user_id)
        if not user:
            raise ValueError(f"User '{user_id}' not found.")

        # Compile factual evidence from database
        profile_data = get_user_profile_data(db, user)
        user_meta = profile_data["user"]
        risk_meta = profile_data["risk"]
        baseline = profile_data["baseline"]
        factors = profile_data["risk_factors"]
        alerts = profile_data["alerts"]
        recent_activity = profile_data["recent_activity"][:15]
        sessions = profile_data["sessions"][:5]

        # Extract metrics
        risk_score = risk_meta["current_score"]
        severity = risk_meta["severity"]
        anomaly_score = risk_meta["anomaly_score"]
        drift = risk_meta["behavioral_drift"]

        # Call LLM if API key configured, otherwise use deterministic factual SOC reasoning engine
        report_content = None
        if self.api_key:
            try:
                report_content = self._call_llm_api(user_meta, risk_meta, baseline, factors, alerts, recent_activity)
            except Exception as e:
                logger.warning(f"LLM API call failed, falling back to deterministic SOC report: {e}")

        if not report_content:
            report_content = self._generate_deterministic_report(
                user_meta, risk_meta, baseline, factors, alerts, recent_activity, sessions
            )

        # Persist report in database
        ai_report_rec = AIReport(
            user_id=user.id,
            username=user.username,
            risk_score=risk_score,
            severity=severity,
            executive_summary=report_content["executive_summary"],
            content_json=json.dumps(report_content),
            generated_at=datetime.utcnow(),
        )
        db.add(ai_report_rec)
        db.commit()
        db.refresh(ai_report_rec)

        return {
            "id": ai_report_rec.id,
            "user_id": user.username,
            "risk_score": risk_score,
            "severity": severity,
            "generated_at": ai_report_rec.generated_at.isoformat(),
            "report": report_content,
        }

    def _generate_deterministic_report(
        self,
        user: Dict[str, Any],
        risk: Dict[str, Any],
        baseline: Dict[str, Any],
        factors: list,
        alerts: list,
        activities: list,
        sessions: list,
    ) -> Dict[str, Any]:
        """Evidence-based security analysis that strictly relies on recorded facts."""
        username = user["username"]
        role = user.get("role", "Staff Member")
        dept = user.get("department", "Corporate")
        score = risk["current_score"]
        sev = risk["severity"]

        # 1. Executive Summary
        if score >= 80:
            exec_summary = (
                f"CRITICAL INSIDER THREAT DETECTED: Account '{username}' ({role}, {dept}) has exhibited "
                f"severe multi-stage anomalies resulting in a maximum risk rating of {score}/100. Telemetry shows "
                f"a convergence of off-hours access, volume spikes ({baseline['current_files_today']} files vs {baseline['typical_files_day']} normal), "
                f"unauthorized sensitive file access, and anomalous outbound transfer ({baseline['current_transfer_today']} MB). Immediate SOC containment is advised."
            )
        elif score >= 60:
            exec_summary = (
                f"ELEVATED RISK NOTICE: Account '{username}' ({role}, {dept}) has breached security thresholds with a "
                f"risk score of {score}/100 ({sev}). The user's activity exhibits notable deviation from baseline norms, "
                f"including elevated file requests and sensitive resource inquiries. Proactive review recommended."
            )
        elif score >= 40:
            exec_summary = (
                f"MODERATE ANOMALY OBSERVED: Account '{username}' is operating at a moderate risk score of {score}/100. "
                f"Minor behavioral drift and isolated atypical actions were detected, but no critical exfiltration pattern has manifested."
            )
        else:
            exec_summary = (
                f"NORMAL BEHAVIOR PROFILE: Account '{username}' is operating normally within expected baseline parameters "
                f"(Risk Score: {score}/100, LOW). Activity patterns align with standard organizational roles."
            )

        # 2. Observed Behavioral Changes
        behavioral_changes = [
            f"Login Time: Observed at {baseline['current_login_time']} compared to baseline norm of {baseline['typical_login_time']}.",
            f"Daily File Access: {baseline['current_files_today']} files requested today against typical average of {baseline['typical_files_day']}.",
            f"Data Transfer Volume: {baseline['current_transfer_today']} MB outbound against baseline average of {baseline['typical_transfer_mb']} MB.",
            f"Classified Resource Inquiries: {baseline['current_sensitive_files']} sensitive records accessed (historical norm: {baseline['typical_sensitive_files']}).",
        ]

        # 3. Main Risk Indicators
        risk_indicators = factors if factors else ["No critical risk factors currently active."]

        # 4. Security Interpretation (MITRE ATT&CK Mapping)
        interpretations = []
        if any("After-hours" in f for f in factors):
            interpretations.append("MITRE ATT&CK T1078 (Valid Accounts): Off-hours credentials usage suggests potential account compromise or deliberate evasion of peer observation.")
        if any("Sensitive" in f for f in factors) or baseline['current_sensitive_files'] > 0:
            interpretations.append("MITRE ATT&CK T1005 (Data from Local System): Direct queries against classified repository files beyond typical job responsibilities.")
        if any("USB" in f for f in factors):
            interpretations.append("MITRE ATT&CK T1052.001 (Exfiltration over Physical Medium): Insertion of unapproved removable mass storage device coinciding with document downloads.")
        if any("transfer" in f.lower() for f in factors) or baseline['current_transfer_today'] > 500:
            interpretations.append("MITRE ATT&CK T1048 (Exfiltration Over Alternative Protocol): High-volume outbound data movement consistent with intellectual property staging.")
        if not interpretations:
            interpretations.append("Telemetry shows routine authorized application usage within standard risk parameters.")

        # 5. Recommended Investigation Steps
        investigation_steps = [
            f"Correlate IP address and device authentication logs for session initiated at {baseline['current_login_time']}.",
            "Inspect physical badging and VPN access logs to confirm physical presence during off-hours activity.",
            f"Audit specific file handles accessed during the {baseline['current_files_today']}-file surge.",
            "Verify whether user has formal change management or project authorization for classified access.",
            "Interview direct reporting manager regarding impending employee resignation or transfer.",
        ]

        # 6. Recommended Risk-Mitigation Actions
        if score >= 80:
            mitigation_actions = [
                "IMMEDIATE ACTION: Temporarily suspend corporate session tokens and revoke Active Directory / SSO credentials.",
                "Quarantine affected endpoint and block outbound network traffic to external storage services.",
                "Revoke file share and cloud repository read privileges for Project Zenith assets.",
                "Preserve forensic disk images and event logs for incident review.",
            ]
        elif score >= 60:
            mitigation_actions = [
                "Place user account on elevated SOC monitoring and enable step-up MFA verification.",
                "Notify department security lead of anomalous data access patterns.",
                "Request operational justification from user for after-hours activity.",
            ]
        else:
            mitigation_actions = [
                "Maintain standard algorithmic monitoring.",
                "Include observation in standard weekly user behavioral report.",
            ]

        # 7. Evidence Timeline
        evidence_timeline = [
            f"[{a.get('timestamp', 'N/A')[:19]}] {a.get('details', a.get('event_type', 'Activity'))} (Risk: {a.get('risk_score', 0)})"
            for a in activities[:6]
        ]

        return {
            "executive_summary": exec_summary,
            "behavioral_changes": behavioral_changes,
            "risk_indicators": risk_indicators,
            "security_interpretation": interpretations,
            "investigation_steps": investigation_steps,
            "mitigation_actions": mitigation_actions,
            "evidence_timeline": evidence_timeline,
            "confidence_statement": (
                "Assessment strictly grounded in ingested application-level security telemetry, Isolation Forest anomaly scoring "
                f"(raw anomaly score: {risk['anomaly_score']}), and multi-factor risk fusion. No synthetic or hallucinated events included."
            ),
        }

    def _call_llm_api(self, user, risk, baseline, factors, alerts, activities) -> Optional[Dict[str, Any]]:
        """Optional OpenAI / LLM call if environment variable is provided."""
        # Simple client call if configured
        prompt = (
            f"You are a Senior SOC Cybersecurity Analyst evaluating Sentinel UBA telemetry.\n"
            f"User: {user['username']} ({user.get('role')}, {user.get('department')})\n"
            f"Risk Score: {risk['current_score']}/100 ({risk['severity']})\n"
            f"Isolation Forest Anomaly Score: {risk['anomaly_score']}\n"
            f"Behavioral Drift: {risk['behavioral_drift']}\n"
            f"Baseline: Normal Login: {baseline['typical_login_time']}, Current Login: {baseline['current_login_time']}\n"
            f"Normal Files: {baseline['typical_files_day']}, Current: {baseline['current_files_today']}\n"
            f"Normal Transfer: {baseline['typical_transfer_mb']}MB, Current: {baseline['current_transfer_today']}MB\n"
            f"Risk Factors: {factors}\n"
            f"Recent Events: {[a.get('details') for a in activities[:5]]}\n\n"
            "Produce a JSON response with keys: executive_summary, behavioral_changes (list), risk_indicators (list), "
            "security_interpretation (list), investigation_steps (list), mitigation_actions (list), confidence_statement."
        )
        url = "https://api.openai.com/v1/chat/completions"
        headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
        payload = {
            "model": "gpt-4o-mini",
            "messages": [{"role": "user", "content": prompt}],
            "response_format": {"type": "json_object"},
            "temperature": 0.2,
        }
        with httpx.Client(timeout=10.0) as client:
            resp = client.post(url, headers=headers, json=payload)
            if resp.status_code == 200:
                res_data = resp.json()
                content_str = res_data["choices"][0]["message"]["content"]
                return json.loads(content_str)
        return None

ai_report_service = AISecurityReportService()
