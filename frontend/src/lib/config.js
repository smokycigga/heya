/**
 * Centralized API Configuration
 * Uses environment variables for deployment flexibility
 */

// Get API URL from environment variable, fallback to localhost for development
export const API_BASE_URL =
  (typeof window !== "undefined" && window.location.hostname === "localhost")
    ? (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000")
    : "https://backend.bodhai.study";

// Production backend URL
export const PRODUCTION_API_URL = "https://backend.bodhai.study";

// Check if we're in production
export const isProduction =
  process.env.NODE_ENV === "production" ||
  (typeof window !== "undefined" &&
    !window.location.hostname.includes("localhost"));

// Get the appropriate API URL based on environment
export function getApiUrl() {
  return API_BASE_URL;
}

const config = {
  API_BASE_URL: getApiUrl(),
  isProduction,
  PRODUCTION_API_URL,
};

export default config;
