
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

const metricStyles = new Map([
    ["Revenue", { Icon: IndianRupee, tone: "green" }],
    ["Customers", { Icon: Users, tone: "blue" }],
    ["Orders", { Icon: ShoppingCart, tone: "amber" }],
    ["Profit", { Icon: Wallet, tone: "violet" }],
    ["Growth", { Icon: TrendingUp, tone: "lime" }]
]);

const defaultMetricStyle = { Icon: Activity, tone: "green" };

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
        <div className="dashboard-shell">
            <header className="dashboard-header">
                <div className="dashboard-header-inner">
                    <div className="dashboard-brand">
                        <span className="brand-mark" aria-hidden="true">
                            <Activity size={19} />
                        </span>
                        <span>Smart Metrics Display</span>
                    </div>
                    <button className="logout-button" onClick={handleLogout}>
                        <LogOut size={17} aria-hidden="true" />
                        Log out
                    </button>
                </div>
            </header>

            <main className="dashboard-container">
                <div className="dashboard-intro">
                    <h1>Business overview</h1>
                </div>

                <div className="dashboard-toolbar">
                    <div>
                        <h2>Key metrics</h2>
                        {!loading && !error && metrics.length > 0 && (
                            <p className="metric-count">
                                {metrics.length} active {metrics.length === 1 ? "metric" : "metrics"}
                            </p>
                        )}
                    </div>

                    <button
                        className="refresh-button"
                        onClick={() =>
                            setRefreshCount((count) => count + 1)
                        }
                        disabled={loading}
                    >
                        <RefreshCw size={17} aria-hidden="true" />
                        Refresh
                    </button>
                </div>

                {loading && <p className="dashboard-status" role="status">Loading metrics…</p>}

                {error && (
                    <div className="error-message" role="alert">{error}</div>
                )}

                {!loading && !error && metrics.length === 0 && (
                    <p className="dashboard-status">No active metrics to display.</p>
                )}

                {!loading && !error && metrics.length > 0 && (
                    <div className="metrics-grid">
                        {metrics.map((metric) => {
                            const { Icon, tone } =
                                metricStyles.get(metric.metric_name) ?? defaultMetricStyle;

                            return (
                                <article
                                    className="metric-card"
                                    data-tone={tone}
                                    key={metric.id}
                                >
                                    <div className="metric-icon">
                                        <Icon size={22} aria-hidden="true" />
                                    </div>

                                    <h3>{metric.metric_name}</h3>

                                    <p className="metric-value">
                                        {formatValue(
                                            metric.metric_value,
                                            metric.unit
                                        )}
                                    </p>

                                    {metric.unit && <p className="metric-unit">{metric.unit}</p>}
                                </article>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
}
