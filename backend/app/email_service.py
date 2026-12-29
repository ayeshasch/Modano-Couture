"""Free-tier Gmail SMTP email notification service for tailor requests."""

from __future__ import annotations

import logging
import os
import smtplib
from email.message import EmailMessage

logger = logging.getLogger("modano.email")


def send_tailor_order_email(
    *,
    customer_email: str,
    customer_name: str,
    garment_type: str,
    measurements_note: str,
    budget_pkr: int,
) -> bool:
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_pass = os.getenv("SMTP_PASS", "").strip()
    notify_to = os.getenv("TAILOR_NOTIFY_EMAIL", smtp_user).strip()
    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
    smtp_port = int(os.getenv("SMTP_PORT", "587"))

    if not smtp_user or not smtp_pass or not notify_to:
        logger.info("SMTP not configured; skipping tailor confirmation email.")
        return False

    msg = EmailMessage()
    msg["Subject"] = f"MODANO Tailor Order Request — {garment_type} ({customer_name})"
    msg["From"] = smtp_user
    msg["To"] = notify_to
    msg.set_content(
        f"New Tailor Order Request\n"
        f"-------------------------\n"
        f"Customer: {customer_name} ({customer_email})\n"
        f"Garment: {garment_type}\n"
        f"Budget: PKR {budget_pkr:,}\n"
        f"Notes/Measurements: {measurements_note}\n"
    )

    try:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)
    except (OSError, smtplib.SMTPException):
        # The request itself is already saved, so a mail problem must not fail it.
        logger.warning("Tailor request email could not be sent.")
        return False
    return True
