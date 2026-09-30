import sys
import argparse
from app.database import SessionLocal, Base, engine
from app.models.admin import Admin
from app.services.auth_service import hash_password


def create_or_update_admin(email: str, password: str, role: str = "superadmin"):
    # Ensure tables exist
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        clean_email = email.lower().strip()
        admin = db.query(Admin).filter(Admin.email == clean_email).first()

        hashed = hash_password(password)
        if admin:
            admin.password_hash = hashed
            admin.role = role
            admin.is_active = True
            db.commit()
            print(f"[SUCCESS] Successfully updated existing admin: {clean_email}")
        else:
            new_admin = Admin(
                email=clean_email,
                password_hash=hashed,
                role=role,
                is_active=True,
            )
            db.add(new_admin)
            db.commit()
            print(f"[SUCCESS] Successfully created new admin: {clean_email}")
    except Exception as e:
        db.rollback()
        print(f"[ERROR] Failed to create/update admin: {e}", file=sys.stderr)
        sys.exit(1)
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Create or update an admin user for Aadhira Portal.")
    parser.add_argument("--email", default="admin@aadhira.org", help="Admin email address")
    parser.add_argument("--password", default="Admin@Aadhira2026!", help="Admin password")
    parser.add_argument("--role", default="admin", help="Admin role (default: admin)")
    args = parser.parse_args()

    create_or_update_admin(args.email, args.password, args.role)
