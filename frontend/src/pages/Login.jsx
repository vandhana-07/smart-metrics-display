
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, ShieldCheck, ArrowRight } from "lucide-react";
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
        <div className="login-container">
            <div className="login-card">
                <div className="login-icon">
                    <ShieldCheck size={36} />
                </div>

                <h1>Smart Metrics Display</h1>
                <p>Sign in to access your dashboard</p>

                {error && (
                    <div className="error-message">{error}</div>
                )}

                {message && (
                    <div className="success-message">{message}</div>
                )}

                {!otpSent ? (
                    <form onSubmit={handleSendOTP}>
                        <label>Email address</label>

                        <div className="input-group">
                            <Mail size={20} />

                            <input
                                type="email"
                                placeholder="Enter your email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <button type="submit" disabled={loading}>
                            {pendingAction === "send" ? "Sending OTP…" : "Send OTP"}
                            <ArrowRight size={18} />
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleVerifyOTP}>
                        <p>Enter the OTP sent to {email}</p>

                        <label>Verification code</label>

                        <input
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

                        <button type="submit" disabled={loading}>
                            {pendingAction === "verify" ? "Verifying…" : "Verify OTP"}
                            <ArrowRight size={18} />
                        </button>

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
                            Change email / Request new OTP
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}
