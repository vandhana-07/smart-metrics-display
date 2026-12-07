
import axios from "axios";

const API = axios.create({
    baseURL: "http://127.0.0.1:8000",
    timeout: 30000
});

export const sendOTP = async (email) => {
    const response = await API.post("/send-otp", {
        email: email
    });

    return response.data;
};

export const verifyOTP = async (email, otp) => {
    const response = await API.post("/verify-otp", {
        email: email,
        otp: otp
    });

    return response.data;
};

export const getMetrics = async (token) => {
    const response = await API.get("/metrics", {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    return response.data;
};
