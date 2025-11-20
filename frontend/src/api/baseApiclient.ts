import axios from 'axios';
import type { AxiosInstance } from 'axios';

// Get API base URL from environment variable, with fallback for development
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8088';

// Create base axios instance
export const api = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true, // Important for cookies
});

// Function to create domain-specific API clients
export const createApiClient = (baseRoute: string): AxiosInstance => {
    return axios.create({
        baseURL: `${API_BASE_URL}${baseRoute}`,
        withCredentials: true,
    });
};
