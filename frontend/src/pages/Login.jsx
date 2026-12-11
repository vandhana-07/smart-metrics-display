
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, Mail, ArrowRight } from "lucide-react";
import { sendOTP, verifyOTP } from "../api";

export default function Login({ setToken }) {
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [otpSent, setOtpSent] = useState(false);
    const [pendingAction, setPendingAction] = useState(null);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [resendCountdown, setResendCountdown] = useState(0);

    const navigate = useNavigate();
    const loading = pendingAction !== null;

    useEffect(() => {
        if (resendCountdown === 0) return undefined;

        const timer = window.setTimeout(() => {
            setResendCountdown((seconds) => seconds - 1);
        }, 1000);

        return () => window.clearTimeout(timer);
    }, [resendCountdown]);

    const handleSendOTP = async (event) => {
        event.preventDefault();
        setPendingAction("send");
        setError("");
        setMessage("");

        try {
            const response = await sendOTP(email);

            setOtpSent(true);
            setResendCountdown(60);
            setMessage(response.message);
        } catch (err) {
            const detail = err.response?.data?.detail;
            setError(
                typeof detail === "string"
                    ? detail
                    : "Failed to send OTP"
            );
        } finally {
            setPendingAction(null);
        }
    };

    const handleResendOTP = async () => {
        setPendingAction("resend");
        setError("");
        setMessage("");

        try {
            const response = await sendOTP(email);
            setOtp("");
            setResendCountdown(60);
            setMessage(response.message);
        } catch (err) {
            const detail = err.response?.data?.detail;
            setError(
                typeof detail === "string"
                    ? detail
                    : "Failed to resend OTP"
            );
        } finally {
            setPendingAction(null);
        }
    };

    const handleVerifyOTP = async (event) => {
        event.preventDefault();
        setPendingAction("verify");
        setError("");
        setMessage("");

        try {
            const response = await verifyOTP(email, otp);

            setToken(response.access_token);

            navigate("/dashboard");
        } catch (err) {
            const detail = err.response?.data?.detail;
            setError(
                typeof detail === "string"
                    ? detail
                    : "OTP verification failed"
            );
        } finally {
            setPendingAction(null);
        }
    };

    return (
        <main className="login-container">
            <div className="login-layout">
                <div className="login-brand">
                    <span className="brand-mark" aria-hidden="true">
                        <Activity size={22} />
                    </span>
                    <p className="login-brand-name">Smart Metrics Display</p>
                    <div className="login-art" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                        <span />
                        <span />
                        <span />
                    </div>
                </div>

                <div className="login-card">
                    <h1>{otpSent ? "Check your email" : "Sign in"}</h1>
                    <p>
                        {otpSent
                            ? <>Enter the six-digit code sent to <strong>{email}</strong>.</>
                            : "Enter your email to get a one-time sign-in code."}
                    </p>

                    {error && (
                        <div className="error-message" role="alert">{error}</div>
                    )}

                    {message && (
                        <div className="success-message" role="status">{message}</div>
                    )}

                    {!otpSent ? (
                        <form onSubmit={handleSendOTP}>
                            <label htmlFor="login-email">Email address</label>

                            <div className="input-group">
                                <Mail size={19} aria-hidden="true" />

                                <input
                                    id="login-email"
                                    type="email"
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>

                            <button className="primary-button" type="submit" disabled={loading}>
                                {pendingAction === "send" ? "Sending OTP…" : "Send OTP"}
                                <ArrowRight size={18} aria-hidden="true" />
                            </button>
                        </form>
                    ) : (
                        <form onSubmit={handleVerifyOTP}>
                            <label htmlFor="login-code">Verification code</label>

                            <input
                                id="login-code"
                                className="otp-input"
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                placeholder="Enter 6-digit OTP"
                                value={otp}
                                onChange={(e) =>
                                    setOtp(e.target.value.replace(/\D/g, ""))
                                }
                                maxLength={6}
                                pattern="[0-9]{6}"
                                required
                            />

                            <button className="primary-button" type="submit" disabled={loading}>
                                {pendingAction === "verify" ? "Verifying…" : "Verify OTP"}
                                <ArrowRight size={18} aria-hidden="true" />
                            </button>

                            <div className="login-actions">
                                <button
                                    type="button"
                                    className="secondary-button"
                                    disabled={loading || resendCountdown > 0}
                                    onClick={handleResendOTP}
                                >
                                    {pendingAction === "resend" && "Resending…"}
                                    {pendingAction !== "resend" && (resendCountdown > 0
                                        ? `Resend OTP in ${resendCountdown}s`
                                        : "Resend OTP")}
                                </button>

                                <button
                                    type="button"
                                    className="secondary-button"
                                    disabled={loading}
                                    onClick={() => {
                                        setOtpSent(false);
                                        setOtp("");
                                        setResendCountdown(0);
                                        setError("");
                                        setMessage("");
                                    }}
                                >
                                    Change email
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </main>
    );
}
