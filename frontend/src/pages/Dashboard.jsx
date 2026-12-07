
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
    IndianRupee,
    Users,
    ShoppingCart,
    TrendingUp,
    Wallet,
    Activity,
    LogOut,
    RefreshCw
} from "lucide-react";

import { getMetrics } from "../api";

const metricIcons = {
    Revenue: IndianRupee,
    Customers: Users,
    Orders: ShoppingCart,
    Profit: Wallet,
    Growth: TrendingUp
};

export default function Dashboard({ token, setToken }) {
    const [metrics, setMetrics] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshCount, setRefreshCount] = useState(0);

    const navigate = useNavigate();

    useEffect(() => {
        let active = true;

        const fetchMetrics = async () => {
            setLoading(true);
            setError("");

            try {
                const data = await getMetrics(token);

                if (active) {
                    setMetrics(data);
                }
            } catch (err) {
                if (!active) return;

                if (
                    err.response?.status === 401 ||
                    err.response?.status === 403
                ) {
                    setToken(null);
                    navigate("/");
                } else {
                    setError("Failed to load metrics");
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchMetrics();

        return () => {
            active = false;
        };
    }, [token, setToken, navigate, refreshCount]);

    const handleLogout = () => {
        setToken(null);
        navigate("/");
    };

    const formatValue = (value, unit) => {
        const number = Number(value);

        if (unit === "INR") {
            return new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency: "INR",
                maximumFractionDigits: 2
            }).format(number);
        }

        if (unit === "%") {
            return `${number}%`;
        }

        return number.toLocaleString("en-IN");
    };

    return (
        <div className="dashboard-container">

            <header className="dashboard-header">
                <div>
                    <h1>Smart Metrics Display</h1>
                    <p>Business performance overview</p>
                </div>

                <button
                    className="logout-button"
                    onClick={handleLogout}
                >
                    <LogOut size={18} />
                    Logout
                </button>
            </header>

            <div className="dashboard-toolbar">
                <h2>Key Metrics</h2>

                <button
                    className="refresh-button"
                    onClick={() =>
                        setRefreshCount((count) => count + 1)
                    }
                    disabled={loading}
                >
                    <RefreshCw size={18} />
                    Refresh
                </button>
            </div>

            {loading && <p>Loading metrics...</p>}

            {error && (
                <div className="error-message">{error}</div>
            )}

            {!loading && !error && metrics.length === 0 && (
                <p>No metrics available.</p>
            )}

            {!loading && !error && (
                <div className="metrics-grid">
                    {metrics.map((metric) => {
                        const Icon =
                            metricIcons[metric.metric_name] || Activity;

                        return (
                            <div
                                className="metric-card"
                                key={metric.id}
                            >
                                <div className="metric-icon">
                                    <Icon size={26} />
                                </div>

                                <h3>{metric.metric_name}</h3>

                                <h2>
                                    {formatValue(
                                        metric.metric_value,
                                        metric.unit
                                    )}
                                </h2>

                                <p>{metric.unit}</p>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
