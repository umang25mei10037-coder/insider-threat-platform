"""
Example Employee Application instrumented with Sentinel SDK.
Demonstrates:
  1. User Login
  2. Page Navigation (PAGE_VIEW)
  3. Document Browsing (FILE_ACCESS)
  4. Accessing Classified Project Assets (SENSITIVE_RESOURCE_ACCESS)
  5. Bulk Download / Data Export (FILE_DOWNLOAD / DATA_EXPORT)
  6. User Logout
"""

import time
import sys
import os

# Add SDK path to sys.path
sys.path.append(os.path.dirname(__file__))
from sentinel_sdk import SentinelClient

def run_team_demo(target_user: str = "U102"):
    print("=" * 65)
    print(f"  Sentinel SDK Integration Demo — Monitoring Employee: {target_user}")
    print("=" * 65)

    # Initialize SDK pointing to Sentinel UBA API
    sentinel = SentinelClient(endpoint="http://localhost:8000/api/v1")

    # Step 1: Employee Logs In
    print(f"\n[1] Employee {target_user} logging in to corporate intranet...")
    res = sentinel.login(user_id=target_user)
    print(f"    -> Sentinel Response: Risk={res.get('risk_score', 0)} Severity={res.get('severity')}")
    time.sleep(1)

    # Step 2: Navigate to Intranet Dashboard
    print(f"\n[2] Navigating to Dashboard...")
    res = sentinel.track(
        user_id=target_user,
        event_type="PAGE_VIEW",
        resource="/intranet/dashboard"
    )
    time.sleep(1)

    # Step 3: Browse Public Documents
    print(f"\n[3] Viewing Public Documents...")
    res = sentinel.track(
        user_id=target_user,
        event_type="FILE_ACCESS",
        resource="Company_Holiday_Calendar_2026.pdf",
        sensitivity="low"
    )
    time.sleep(1)

    # Step 4: Access Classified Project Zenith Asset
    print(f"\n[4] Accessing Restricted Engineering Asset...")
    res = sentinel.track(
        user_id=target_user,
        event_type="SENSITIVE_RESOURCE_ACCESS",
        resource="Project_Zenith_Classified_Blueprints.docx",
        sensitivity="critical"
    )
    print(f"    -> Sentinel Response: Risk={res.get('risk_score', 0)} Severity={res.get('severity')}")
    if res.get("alert_generated"):
        print(f"    [!] ALERT TRIGGERED: {res.get('alert_details', {}).get('description')}")
    time.sleep(1)

    # Step 5: Large Data Download / Exfiltration
    print(f"\n[5] Downloading 1.2GB Compressed Archive to USB storage...")
    res = sentinel.track(
        user_id=target_user,
        event_type="FILE_DOWNLOAD",
        resource="Project_Zenith_Full_Source_Archive.zip",
        sensitivity="critical",
        metadata={"size_mb": 1200.0, "destination": "USB_SanDisk_128GB"}
    )
    print(f"    -> Sentinel Response: Risk={res.get('risk_score', 0)} Severity={res.get('severity')}")
    if res.get("alert_generated"):
        print(f"    [!] CRITICAL ALERT TRIGGERED: {res.get('alert_details', {}).get('description')}")
    time.sleep(1)

    # Step 6: Employee Logs Out
    print(f"\n[6] Employee {target_user} logging out...")
    res = sentinel.logout(user_id=target_user)
    print("    -> Session closed. Duration recorded.")

    print("\n" + "=" * 65)
    print("  Demo completed! Check the Sentinel UBA Web Console (http://localhost:5173)")
    print(f"  Inspect user: http://localhost:5173/users/{target_user}")
    print("=" * 65)

if __name__ == "__main__":
    user = sys.argv[1] if len(sys.argv) > 1 else "U102"
    run_team_demo(user)
