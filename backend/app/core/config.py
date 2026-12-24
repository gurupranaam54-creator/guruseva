from functools import lru_cache
from typing import Literal

from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL

INSECURE_SECRET = "local-development-only"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: Literal["local", "test", "production"] = "local"
    # Public address of the website. The API is served from the same origin under /api.
    site_url: str = "http://localhost:3000"
    secret_key: SecretStr = SecretStr(INSECURE_SECRET)

    db_host: str = "localhost"
    db_port: int = 5432
    db_name: str = "guruseva"
    db_user: str = "guruseva"
    db_password: SecretStr = SecretStr("guruseva")
    db_sslmode: str = "prefer"

    session_days: int = 30

    google_client_id: str = ""
    google_client_secret: SecretStr = SecretStr("")

    stripe_secret_key: SecretStr = SecretStr("")
    stripe_webhook_secret: SecretStr = SecretStr("")
    nonprofit_legal_name: str = ""
    nonprofit_ein: str = ""

    email_backend: Literal["smtp", "ses"] = "smtp"
    email_from: str = "Guruji Sangat Portland <no-reply@localhost>"
    smtp_host: str = "localhost"
    smtp_port: int = 1025
    aws_region: str = "us-west-2"

    @property
    def database_url(self) -> URL:
        return URL.create(
            "postgresql+psycopg",
            username=self.db_user,
            password=self.db_password.get_secret_value(),
            host=self.db_host,
            port=self.db_port,
            database=self.db_name,
            query={"sslmode": self.db_sslmode},
        )

    @property
    def secure_cookies(self) -> bool:
        return self.site_url.startswith("https://")

    @property
    def google_enabled(self) -> bool:
        return bool(self.google_client_id and self.google_client_secret.get_secret_value())

    @property
    def donations_enabled(self) -> bool:
        # Receipts must name the nonprofit, so donations stay off until that is configured.
        return bool(
            self.stripe_secret_key.get_secret_value()
            and self.stripe_webhook_secret.get_secret_value()
            and self.nonprofit_legal_name
            and self.nonprofit_ein
        )

    @model_validator(mode="after")
    def refuse_insecure_production(self) -> "Settings":
        if self.environment == "production":
            secret = self.secret_key.get_secret_value()
            if secret == INSECURE_SECRET or len(secret) < 32:
                raise ValueError("SECRET_KEY must be a random value of 32+ characters")
            if not self.secure_cookies:
                raise ValueError("SITE_URL must use https in production")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
