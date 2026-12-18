from pydantic_settings import BaseSettings, SettingsConfigDict


# contains common application configuration and reusable infrastructure

class Settings(BaseSettings):

    APP_NAME: str = "Student Review System"

    # When DATABASE_URL is set (production/Render) it takes precedence and
    # the individual DB_* settings below are optional. For local MySQL
    # development, leave DATABASE_URL unset and fill in DB_* instead.
    DATABASE_URL: str | None = None

    DB_HOST: str = ""
    DB_PORT: int = 3306
    DB_NAME: str = ""
    DB_USER: str = ""
    DB_PASSWORD: str = ""

    JWT_SECRET_KEY: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # Comma-separated browser origins allowed by CORS (only relevant for
    # direct browser->API calls / Swagger UI; the Next.js BFF proxy does
    # not need CORS). Example: https://your-frontend.example.com
    FRONTEND_ORIGIN: str = ""

    # Optional first-admin bootstrap: when INITIAL_ADMIN_EMAIL and
    # INITIAL_ADMIN_PASSWORD (>= 12 chars) are set at startup, the admin is
    # created if it does not exist yet. Remove these vars after first login.
    INITIAL_ADMIN_NAME: str = "BridgeLabz Admin"
    INITIAL_ADMIN_EMAIL: str = ""
    INITIAL_ADMIN_PASSWORD: str = ""
    INITIAL_ADMIN_ROLE: str = "MAIN_MENTOR"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
