
import { useState } from "react";
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import "./App.css";

export default function App() {
    const [token, updateToken] = useState(() => {
        return sessionStorage.getItem("access_token");
    });

    const setToken = (newToken) => {
        if (newToken) {
            sessionStorage.setItem(
                "access_token",
                newToken
            );
        } else {
            sessionStorage.removeItem("access_token");
        }

        updateToken(newToken);
    };

    return (
        <BrowserRouter>
            <Routes>
                <Route
                    path="/"
                    element={
                        token ? (
                            <Navigate to="/dashboard" replace />
                        ) : (
                            <Login setToken={setToken} />
                        )
                    }
                />

                <Route
                    path="/dashboard"
                    element={
                        token ? (
                            <Dashboard
                                token={token}
                                setToken={setToken}
                            />
                        ) : (
                            <Navigate to="/" replace />
                        )
                    }
                />

                <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                />
            </Routes>
        </BrowserRouter>
    );
}
