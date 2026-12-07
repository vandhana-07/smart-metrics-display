
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, ShieldCheck, ArrowRight } from "lucide-react";
import { sendOTP, verifyOTP } from "../api";

export default function Login({ setToken }) {
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [otpSent, setOtpSent] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const navigate = useNavigate();

    const handleSendOTP = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError("");
        setMessage("");

        try {
            const response = await sendOTP(email);

            setOtpSent(true);
            setMessage(response.message);
        } catch (err) {
            const detail = err.response?.data?.detail;
            setError(
                typeof detail === "string"
                    ? detail
                    : "Failed to send OTP"
            );
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOTP = async (event) => {
        event.preventDefault();
        setLoading(true);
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
            setLoading(false);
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
                            {loading ? "Sending OTP..." : "Send OTP"}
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
                            {loading ? "Verifying..." : "Verify OTP"}
                            <ArrowRight size={18} />
                        </button>

                        <button
                            type="button"
                            className="secondary-button"
                            disabled={loading}
                            onClick={() => {
                                setOtpSent(false);
                                setOtp("");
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
