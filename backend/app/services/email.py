import logging

import aiosmtplib
from email.message import EmailMessage

from app.config import settings

logger = logging.getLogger(__name__)


async def send_email(to_email: str, subject: str, body: str) -> bool:
    if not settings.smtp_user or not settings.smtp_password:
        logger.info("[EMAIL FALLBACK] To: %s | Subject: %s | Body: %s", to_email, subject, body)
        return False

    message = EmailMessage()
    message["From"] = settings.smtp_from
    message["To"] = to_email
    message["Subject"] = subject
    message.set_content(body)

    try:
        await aiosmtplib.send(
            message,
            hostname=settings.smtp_host,
            port=settings.smtp_port,
            username=settings.smtp_user,
            password=settings.smtp_password,
            start_tls=True,
        )
        return True
    except Exception as exc:
        logger.error("Email send failed: %s", exc)
        logger.info("[EMAIL FALLBACK] To: %s | Subject: %s | Body: %s", to_email, subject, body)
        return False


async def notify_owner_high_interest(owner_email: str, tenant_name: str, listing_title: str, score: float):
    subject = f"High-match tenant interested in {listing_title}"
    body = (
        f"Hello,\n\n{tenant_name} expressed interest in your listing '{listing_title}' "
        f"with a compatibility score of {score:.0f}/100.\n\n"
        f"Review the request in your dashboard: {settings.frontend_url}/owner\n"
    )
    await send_email(owner_email, subject, body)


async def notify_tenant_interest_decision(
    tenant_email: str,
    listing_title: str,
    decision: str,
):
    subject = f"Your interest in {listing_title} was {decision}"
    body = (
        f"Hello,\n\nThe owner has {decision} your interest request for '{listing_title}'.\n"
    )
    if decision == "accepted":
        body += f"You can now chat with the owner here: {settings.frontend_url}/chat\n"
    await send_email(tenant_email, subject, body)
