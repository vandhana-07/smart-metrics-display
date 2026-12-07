import os
import smtplib
import ssl
from email.message import EmailMessage
from dotenv import load_dotenv

load_dotenv()

def send_otp_email(recipient, otp):
    sender = os.getenv("SMTP_EMAIL")
    password = os.getenv("SMTP_PASSWORD")

    message = EmailMessage()
    message["Subject"] = "Smart Metrics Display - Login OTP"
    message["From"] = sender
    message["To"] = recipient

    message.set_content(
        f"Your login OTP is: {otp}\n"
        "This OTP is valid for 5 minutes.\n"
        "Do not share this OTP with anyone."
    )

    with smtplib.SMTP(
        os.getenv("SMTP_HOST"),
        int(os.getenv("SMTP_PORT"))
    ) as server:
        server.starttls(context=ssl.create_default_context())
        server.login(sender, password)
        server.send_message(message)

    print("Email sent successfully!")


if __name__ == "__main__":
    recipient = input("Enter recipient email: ")
    send_otp_email(recipient, "123456")