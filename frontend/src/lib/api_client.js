import { getApiUrl } from './config';

const API_BASE_URL = getApiUrl();

export const api = {
    // Auth
    login: async (email, password) => {
        const formData = new FormData();
        formData.append('username', email);
        formData.append('password', password);

        const response = await fetch(`${API_BASE_URL}/token`, {
            method: "POST",
            body: formData, // OAuth2PasswordRequestForm expects form data
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || "Login failed");
        }
        const data = await response.json();
        localStorage.setItem("token", data.access_token);
        return data;
    },

    register: async (email, password, fullName) => {
        const response = await fetch(`${API_BASE_URL}/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password, full_name: fullName }),
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || "Registration failed");
        }
        return await response.json();
    },

    logout: () => {
        localStorage.removeItem("token");
        window.location.href = "/login";
    },

    getHeaders: () => {
        const token = localStorage.getItem("token");
        const headers = { "Content-Type": "application/json" };
        if (token) {
            headers["Authorization"] = `Bearer ${token}`;
        }
        return headers;
    },

    // Tests
    generateTest: async (payload) => {
        const response = await fetch(`${API_BASE_URL}/generate_test`, {
            method: "POST",
            headers: api.getHeaders(),
            body: JSON.stringify(payload),
        });
        if (response.status === 401) {
            api.logout();
            throw new Error("Unauthorized");
        }
        if (!response.ok) throw new Error("Failed to generate test");
        return await response.json();
    },

    submitTest: async (payload) => {
        const response = await fetch(`${API_BASE_URL}/submit_test`, {
            method: "POST",
            headers: api.getHeaders(),
            body: JSON.stringify(payload),
        });
        if (response.status === 401) {
            api.logout();
            throw new Error("Unauthorized");
        }
        if (!response.ok) throw new Error("Failed to submit test");
        return await response.json();
    },

    getHealth: async () => {
        const response = await fetch(`${API_BASE_URL}/`);
        return response.json();
    }
};

