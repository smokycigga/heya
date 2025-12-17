/**
 * Centralized API Configuration
 * Uses environment variables for deployment flexibility
 */

// Get API URL from environment variable, fallback to localhost for development
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined" && window.location.hostname === "localhost"
    ? "http://localhost:8000"
    : "https://bodh-backend.humblefool13.dev");

// Production backend URL
export const PRODUCTION_API_URL = "https://bodh-backend.humblefool13.dev";

// Check if we're in production
export const isProduction =
  process.env.NODE_ENV === "production" ||
  (typeof window !== "undefined" &&
    !window.location.hostname.includes("localhost"));

// Get the appropriate API URL based on environment
export function getApiUrl() {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }

  if (isProduction) {
    return PRODUCTION_API_URL;
  }

  return "http://localhost:8000";
}

const config = {
  API_BASE_URL: getApiUrl(),
  isProduction,
  PRODUCTION_API_URL,
};

export default config;
