from email.message import EmailMessage
import smtplib
from app.core.config import get_settings


class EmailNotConfiguredError(RuntimeError):
    pass


class EmailDeliveryError(RuntimeError):
    pass


def send_otp_email(to_email: str, otp_code: str, full_name: str = "") -> None:
    """Send a 6-digit password reset OTP email using configured Gmail SMTP."""
    settings = get_settings()
    if not settings.smtp_configured:
        raise EmailNotConfiguredError(
            "Gmail SMTP is not configured. Set SMTP_USER and SMTP_PASSWORD (Gmail App Password) in backend/.env."
        )

    greeting = f"Hi {full_name}," if full_name else "Hi,"
    msg = EmailMessage()
    msg["Subject"] = f"CollabOS AI — Your Password Reset OTP: {otp_code}"
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_FROM_EMAIL}>"
    msg["To"] = to_email

    text_body = (
        f"{greeting}\n\n"
        f"We received a request to reset your CollabOS AI password.\n\n"
        f"Your 6-digit verification OTP is: {otp_code}\n\n"
        f"This code expires in 10 minutes. Never share this code with anyone.\n"
        f"If you did not request a password reset, you can safely ignore this email.\n"
    )
    html_body = f"""
    <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background:#080B16; color:#F5F6FC; padding:24px; border-radius:12px;">
      <h2 style="color:#35C8E8; margin-top:0;">CollabOS AI Password Reset</h2>
      <p>{greeting}</p>
      <p>Use the 6-digit verification code below to reset your password:</p>
      <div style="font-size:28px; font-weight:800; letter-spacing:8px; background:#11172A; border:1px solid #7657FF; padding:16px 24px; border-radius:10px; display:inline-block; color:#FFFFFF; margin:12px 0;">
        {otp_code}
      </div>
      <p style="color:#9299AE; font-size:13px;">This OTP expires in <strong>10 minutes</strong>. Do not share it with anyone.</p>
      <p style="color:#9299AE; font-size:12px;">If you did not request this, you can safely ignore this message.</p>
    </div>
    """
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
            server.ehlo()
            if settings.SMTP_USE_TLS:
                server.starttls()
                server.ehlo()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
    except smtplib.SMTPException as exc:
        raise EmailDeliveryError(f"Failed to send OTP email via Gmail SMTP: {exc}") from exc
    except OSError as exc:
        raise EmailDeliveryError(f"Could not connect to Gmail SMTP server: {exc}") from exc
