
import os
import hmac
import jwt

from fastapi import FastAPI, HTTPException, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, Field
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv

from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from database import get_connection
from otp_service import generate_otp, hash_otp
from email_service import send_otp_email
from rate_limiter import limiter

load_dotenv()

app = FastAPI()
security = HTTPBearer()

JWT_SECRET = os.environ["JWT_SECRET"]

# RATE LIMITING CONFIGURATION

app.state.limiter = limiter

app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler
)

app.add_middleware(SlowAPIMiddleware)

# CORS CONFIGURATION

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"]
)


class EmailRequest(BaseModel):
    email: EmailStr


class OTPRequest(BaseModel):
    email: EmailStr
    otp: str = Field(pattern=r"^[0-9]{6}$")


def is_authorized(cursor, email):
    cursor.execute(
        """
        SELECT id FROM authorized_users
        WHERE email = %s AND is_active = TRUE
        """,
        (email,)
    )

    return cursor.fetchone() is not None


def create_token(email):
    payload = {
        "sub": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=1)
    }

    return jwt.encode(
        payload,
        JWT_SECRET,
        algorithm="HS256"
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        payload = jwt.decode(
            credentials.credentials,
            JWT_SECRET,
            algorithms=["HS256"],
            options={"require": ["exp", "sub"]}
        )

        email = payload["sub"]

    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired login token"
        )

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        if not is_authorized(cursor, email):
            raise HTTPException(
                status_code=403,
                detail="Access denied"
            )

        return email

    finally:
        cursor.close()
        conn.close()


@app.get("/")
def home(request: Request):
    return {
        "message": "Smart Metrics Display API is running"
    }


@app.get("/metrics")
@limiter.limit("60/minute")
def get_metrics(
    request: Request,
    email: str = Depends(get_current_user)
):
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT id, metric_name, metric_value, unit, created_at, is_active
            FROM metrics
            WHERE is_active = 'Y'
            ORDER BY id
            """
        )
        return cursor.fetchall()

    finally:
        cursor.close()
        conn.close()


@app.post("/send-otp")
@limiter.limit("5/minute")
def send_otp(request: Request, data: EmailRequest):
    email = data.email.lower()

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        if not is_authorized(cursor, email):
            raise HTTPException(
                status_code=403,
                detail="This email is not authorized"
            )

        otp = generate_otp()
        otp_hash = hash_otp(email, otp)

        now = datetime.now(timezone.utc).replace(tzinfo=None)
        expires_at = now + timedelta(minutes=5)

        cursor.execute("SET time_zone = '+00:00'")

        cursor.execute(
            """
            SELECT created_at FROM email_otps
            WHERE email = %s FOR UPDATE
            """,
            (email,)
        )

        existing = cursor.fetchone()

        if existing:
            elapsed = (
                now - existing["created_at"]
            ).total_seconds()

            if elapsed < 60:
                raise HTTPException(
                    status_code=429,
                    detail="Please wait before requesting another OTP"
                )

        cursor.execute(
            """
            INSERT INTO email_otps
            (email, otp_hash, expires_at, attempts, created_at)
            VALUES (%s, %s, %s, 0, %s)
            ON DUPLICATE KEY UPDATE
                otp_hash = %s,
                expires_at = %s,
                attempts = 0,
                created_at = %s
            """,
            (
                email,
                otp_hash,
                expires_at,
                now,
                otp_hash,
                expires_at,
                now
            )
        )

        send_otp_email(email, otp)

        conn.commit()

        return {
            "message": "OTP sent successfully"
        }

    except HTTPException:
        conn.rollback()
        raise

    except Exception:
        conn.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to send OTP"
        )

    finally:
        cursor.close()
        conn.close()


@app.post("/verify-otp")
@limiter.limit("10/minute")
def verify_otp(request: Request, data: OTPRequest):
    email = data.email.lower()

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        if not is_authorized(cursor, email):
            raise HTTPException(
                status_code=403,
                detail="This email is not authorized"
            )

        cursor.execute("SET time_zone = '+00:00'")

        cursor.execute(
            """
            SELECT * FROM email_otps
            WHERE email = %s FOR UPDATE
            """,
            (email,)
        )

        record = cursor.fetchone()

        if not record:
            raise HTTPException(
                status_code=400,
                detail="Request an OTP first"
            )

        now = datetime.now(timezone.utc).replace(tzinfo=None)

        if now >= record["expires_at"]:
            raise HTTPException(
                status_code=400,
                detail="OTP expired"
            )

        if record["attempts"] >= 5:
            raise HTTPException(
                status_code=429,
                detail="Maximum attempts reached. Request a new OTP."
            )

        submitted_hash = hash_otp(email, data.otp)

        if not hmac.compare_digest(
            submitted_hash,
            record["otp_hash"]
        ):
            cursor.execute(
                """
                UPDATE email_otps
                SET attempts = attempts + 1
                WHERE email = %s
                """,
                (email,)
            )

            conn.commit()

            raise HTTPException(
                status_code=400,
                detail="Incorrect OTP"
            )

        token = create_token(email)

        cursor.execute(
            "DELETE FROM email_otps WHERE email = %s",
            (email,)
        )

        conn.commit()

        return {
            "message": "Login successful",
            "access_token": token,
            "token_type": "bearer"
        }

    finally:
        cursor.close()
        conn.close()
