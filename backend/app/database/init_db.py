import os
import sqlite3
from datetime import datetime, timedelta
import bcrypt
from sqlalchemy.exc import IntegrityError
from .engine import Base, engine, SessionLocal, DATABASE_URL
from ..models.user import User
from ..models.activity import Activity
from ..models.user_profile import UserProfile
from ..models.alert import Alert
from ..models.alert_reason import AlertReason
from ..models.session import UserSession
from ..models.telemetry import TelemetryEvent
from ..models.risk_snapshot import RiskSnapshot
from ..models.ai_report import AIReport

USER_METADATA = {
    "admin": {"dept": "Security Operations", "role": "Lead SOC Analyst", "user_type": "ROLE_ADMIN"},
    "soc_analyst": {"dept": "Security Operations", "role": "SOC Analyst", "user_type": "ROLE_SOC_ANALYST"},
    "U101": {"dept": "Engineering", "role": "Frontend Developer", "user_type": "ROLE_EMPLOYEE"},
    "U102": {"dept": "Data & Analytics", "role": "Senior Analyst", "user_type": "ROLE_EMPLOYEE"},
    "U103": {"dept": "Finance", "role": "Financial Controller", "user_type": "ROLE_EMPLOYEE"},
    "U104": {"dept": "Human Resources", "role": "HR Specialist", "user_type": "ROLE_EMPLOYEE"},
    "U105": {"dept": "DevOps & Cloud", "role": "Infrastructure Engineer", "user_type": "ROLE_EMPLOYEE"},
    "U106": {"dept": "Sales", "role": "Account Executive", "user_type": "ROLE_EMPLOYEE"},
    "U107": {"dept": "Product", "role": "Product Manager", "user_type": "ROLE_EMPLOYEE"},
    "U108": {"dept": "Legal & Compliance", "role": "Compliance Officer", "user_type": "ROLE_EMPLOYEE"},
    "U109": {"dept": "IT Support", "role": "Systems Administrator", "user_type": "ROLE_EMPLOYEE"},
    "U110": {"dept": "Marketing", "role": "Growth Specialist", "user_type": "ROLE_EMPLOYEE"},
}

EMPLOYEE_NAMES = {
    "U101": "Alice Vance",
    "U102": "John Doe",
    "U103": "Sarah Jenkins",
    "U104": "Marcus Brody",
    "U105": "David Kim",
    "U106": "Emily Chen",
    "U107": "Robert Taylor",
    "U108": "Laura Martinez",
    "U109": "James Wilson",
    "U110": "Nina Patel",
}

def migrate_existing_schema():
    """Ensure SQLite table schemas include any newly added columns without wiping data."""
    if "sqlite" in DATABASE_URL:
        db_path = DATABASE_URL.replace("sqlite:///", "").replace("./", "")
        if os.path.exists(db_path):
            try:
                conn = sqlite3.connect(db_path)
                cursor = conn.cursor()
                cursor.execute("PRAGMA table_info(users)")
                columns = [col[1] for col in cursor.fetchall()]
                if "department" not in columns:
                    cursor.execute("ALTER TABLE users ADD COLUMN department VARCHAR DEFAULT 'Engineering'")
                if "role" not in columns:
                    cursor.execute("ALTER TABLE users ADD COLUMN role VARCHAR DEFAULT 'Staff'")
                if "user_type" not in columns:
                    cursor.execute("ALTER TABLE users ADD COLUMN user_type VARCHAR DEFAULT 'ROLE_EMPLOYEE'")

                # Migrate telemetry_events source column
                cursor.execute("PRAGMA table_info(telemetry_events)")
                tel_columns = [col[1] for col in cursor.fetchall()]
                if "source" not in tel_columns:
                    cursor.execute("ALTER TABLE telemetry_events ADD COLUMN source VARCHAR DEFAULT 'LIVE'")

                conn.commit()
                conn.close()
            except Exception as e:
                print(f"Schema migration notice: {e}")

def get_password_hash(password: str) -> str:
    pwd_bytes = password.encode("utf-8")[:72]
    return bcrypt.hashpw(pwd_bytes, bcrypt.gensalt()).decode("utf-8")

def check_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8")[:72], hashed.encode("utf-8"))
    except Exception:
        return False

def create_demo_data():
    migrate_existing_schema()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Check if users already exist
        existing_admin = db.query(User).filter(User.username == "admin").first()
        if not existing_admin:
            # ── Admin user ──────────────────────────────────────
            admin = User(
                email="admin@example.com",
                username="admin",
                hashed_password=get_password_hash("AdminPass123"),
                is_admin=True,
                is_active=True,
                department="Security Operations",
                role="Lead SOC Analyst",
                user_type="ROLE_ADMIN",
            )
            db.add(admin)
            db.flush()

            # ── SOC Analyst user ────────────────────────────────
            soc = User(
                email="soc@example.com",
                username="soc_analyst",
                hashed_password=get_password_hash("SocPass123"),
                is_admin=False,
                is_active=True,
                department="Security Operations",
                role="SOC Analyst",
                user_type="ROLE_SOC_ANALYST",
            )
            db.add(soc)
            db.flush()

            # ── Employee users U101-U110 ────────────────────────
            users_data = [
                {"email": f"u{i}@example.com", "username": f"U{i}", "is_admin": False}
                for i in range(101, 111)
            ]
            user_objs = []
            for u in users_data:
                meta = USER_METADATA.get(u["username"], {"dept": "Engineering", "role": "Staff", "user_type": "ROLE_EMPLOYEE"})
                user = User(
                    email=u["email"],
                    username=u["username"],
                    # Development-only password: EmployeePass123
                    hashed_password=get_password_hash("EmployeePass123"),
                    is_admin=u["is_admin"],
                    is_active=True,
                    department=meta["dept"],
                    role=meta["role"],
                    user_type=meta["user_type"],
                )
                db.add(user)
                user_objs.append(user)
            db.flush()

            for user in [admin, soc] + user_objs:
                profile = UserProfile(
                    user_id=user.id,
                    avg_files_per_day=25,
                    avg_login_hour=9,
                    avg_sensitive_files=0,
                    avg_data_transfer_mb=10,
                    avg_usb_usage=False,
                    created_at=datetime.utcnow(),
                )
                db.add(profile)
            db.flush()

            # Insert sample activities for critical target user U102
            critical_user = db.query(User).filter(User.username == "U102").first()
            if critical_user:
                seq = [
                    ("login", "After-hours login detected (02:37 AM)", 30),
                    ("file_access", "Mass file access (347 files in 12 min)", 60),
                    ("sensitive_file", "Accessed sensitive file: Project_Zenith_v3.docx", 70),
                    ("usb", "USB connected (SanDisk 128GB)", 80),
                    ("data_transfer", "Large data transfer (1.2GB)", 90),
                    ("alert", "CRITICAL ALERT: Insider threat pattern confirmed", 92),
                ]
                now = datetime.utcnow()
                for i, (ev_type, detail, risk) in enumerate(seq):
                    act = Activity(
                        user_id=critical_user.id,
                        event_type=ev_type,
                        timestamp=now - timedelta(minutes=(len(seq) - i) * 10),
                        details=detail,
                        risk_score=risk,
                    )
                    db.add(act)

                alert = Alert(
                    user_id=critical_user.id,
                    risk_score=92,
                    severity="critical",
                    description="Multiple anomalous behaviors detected: After-hours exfiltration",
                    created_at=now,
                    is_reviewed=False,
                )
                db.add(alert)
                db.flush()

                reasons = [
                    "After-hours login",
                    "Mass file access (347 files)",
                    "Sensitive file access",
                    "USB activity",
                    "Large data transfer",
                ]
                for reason in reasons:
                    db.add(AlertReason(alert_id=alert.id, reason=reason))

            db.commit()
            print("Demo data created successfully (admin + soc_analyst + U101-U110).")
        else:
            # Existing database: update departments, roles, and user_type if missing
            users = db.query(User).all()
            for u in users:
                meta = USER_METADATA.get(u.username)
                if meta:
                    if not u.department:
                        u.department = meta["dept"]
                    if not u.role:
                        u.role = meta["role"]
                    if not u.user_type or u.user_type == "ROLE_EMPLOYEE":
                        u.user_type = meta.get("user_type", "ROLE_EMPLOYEE")

                # Set user_type based on is_admin for legacy users
                if u.is_admin and (not u.user_type or u.user_type == "ROLE_EMPLOYEE"):
                    u.user_type = "ROLE_ADMIN"

                # Ensure employees have proper password (update if N/A)
                if u.hashed_password == "N/A" and u.username.startswith("U"):
                    u.hashed_password = get_password_hash("EmployeePass123")

            # Ensure SOC analyst exists
            soc_user = db.query(User).filter(User.username == "soc_analyst").first()
            if not soc_user:
                soc_user = User(
                    email="soc@example.com",
                    username="soc_analyst",
                    hashed_password=get_password_hash("SocPass123"),
                    is_admin=False,
                    is_active=True,
                    department="Security Operations",
                    role="SOC Analyst",
                    user_type="ROLE_SOC_ANALYST",
                )
                db.add(soc_user)
                db.flush()
                db.add(UserProfile(
                    user_id=soc_user.id,
                    avg_files_per_day=25,
                    avg_login_hour=9,
                    avg_sensitive_files=0,
                    avg_data_transfer_mb=10,
                    avg_usb_usage=False,
                    created_at=datetime.utcnow(),
                ))

            # Ensure profiles exist for all users
            for u in db.query(User).all():
                prof = db.query(UserProfile).filter(UserProfile.user_id == u.id).first()
                if not prof:
                    db.add(UserProfile(
                        user_id=u.id,
                        avg_files_per_day=25,
                        avg_login_hour=9,
                        avg_sensitive_files=0,
                        avg_data_transfer_mb=10,
                        avg_usb_usage=False,
                        created_at=datetime.utcnow(),
                    ))

            # Ensure all employees have EmployeePass123 password
            for u in db.query(User).filter(User.username.like("U%")).all():
                if u.hashed_password == "N/A" or not check_password("EmployeePass123", u.hashed_password):
                    u.hashed_password = get_password_hash("EmployeePass123")

            db.commit()
            print("Demo data already exists (verified and updated metadata + user_type).")
    except Exception as e:
        db.rollback()
        print(f"Database initialization error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    create_demo_data()
