
from getpass import getpass

from sqlalchemy import select

from app.database.connection import SessionLocal
from app.models.user import User
from app.models.role import Role
from app.core.security import hash_password


ALLOWED_ROLES = {
    "MAIN_MENTOR",
    "SUB_MENTOR",
    "PH",
    "OTHERS"
}


def create_user():

    name = input("Enter name: ").strip()
    email = input("Enter email: ").strip().lower()

    role_name = input(
        "Enter role (MAIN_MENTOR/SUB_MENTOR/PH/OTHERS): "
    ).strip().upper()

    # Validate role
    if role_name not in ALLOWED_ROLES:
        print("Invalid role. Allowed roles:", ", ".join(sorted(ALLOWED_ROLES)))
        return

    password = getpass("Enter password: ")
    confirm_password = getpass("Confirm password: ")

    # Validate password
    if len(password) < 12:
        print("Password must contain at least 12 characters.")
        return

    if password != confirm_password:
        print("Passwords do not match.")
        return

    if not name or not email:
        print("Name and email are required.")
        return

    db = SessionLocal()

    try:
        # Check whether email already exists
        existing_user = db.scalar(
            select(User).where(User.email == email)
        )

        if existing_user:
            print("User with this email already exists.")
            return

        # Find existing role
        role = db.scalar(
            select(Role).where(Role.name == role_name)
        )

        # Create role only if it does not exist
        if role is None:
            role = Role(
                name=role_name,
                description=f"{role_name} user"
            )

            db.add(role)
            db.flush()

        # Create user with Argon2 password hash
        user = User(
            name=name,
            email=email,
            password_hash=hash_password(password),
            role_id=role.id,
            is_active=True
        )

        db.add(user)
        db.commit()

        print("\nUser created successfully!")
        print("User ID:", user.id)
        print("Name:", user.name)
        print("Email:", user.email)
        print("Role:", role.name)

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    create_user()