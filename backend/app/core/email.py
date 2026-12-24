import logging
import smtplib
from email.message import EmailMessage

import boto3

from app.core.config import get_settings

logger = logging.getLogger(__name__)

SIGN_OFF = "\n\nJai Guruji,\nGuruji Sangat Portland"


def send_email(to: str, subject: str, body: str) -> bool:
    """Send one plain-text email. Failures are logged, never raised to the visitor."""
    settings = get_settings()
    message = EmailMessage()
    message["From"] = settings.email_from
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body + SIGN_OFF)
    try:
        if settings.email_backend == "ses":
            boto3.client("sesv2", region_name=settings.aws_region).send_email(
                FromEmailAddress=settings.email_from,
                Destination={"ToAddresses": [to]},
                Content={"Raw": {"Data": message.as_bytes()}},
            )
        else:
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as smtp:
                smtp.send_message(message)
    except Exception:
        # The address is left out on purpose: logs should not collect member emails.
        logger.exception("Could not send email with subject %r", subject)
        return False
    return True


def send_to_many(recipients: list[str], subject: str, body: str) -> None:
    """One message per person, so members never see each other's addresses."""
    failed = sum(not send_email(to, subject, body) for to in recipients)
    logger.info("Sent %r to %d members, %d failed", subject, len(recipients) - failed, failed)
