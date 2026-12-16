import axios from 'axios';
import { showAlert } from './sweetalert';

const baseURL = import.meta.env.VITE_API_BASE_URL;

const api = axios.create({
    baseURL: baseURL?.endsWith('/') ? baseURL.slice(0, -1) : baseURL,
    headers: {
        'X-Requested-With': 'XMLHttpRequest',
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    
    // Ensure token is a valid string and not "null"/"undefined" strings
    if (token && token !== 'null' && token !== 'undefined') {
        if (config.headers) {
            if (typeof config.headers.set === 'function') {
                config.headers.set('Authorization', `Bearer ${token}`);
            } else {
                config.headers.Authorization = `Bearer ${token}`;
            }
        }
    }

    return config;
}, (error) => {
    return Promise.reject(error);
});

let isShowingAuthAlert = false;

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const status = error?.response?.status;
        const message = error?.response?.data?.message || error?.message;
        const config = error?.config;

        // Skip auth check for login to avoid loops
        const isLoginRoute = config?.url?.includes('/auth/login');

        if (!isLoginRoute && !isShowingAuthAlert && (status === 401 || String(message).toLowerCase().includes('unauthenticated'))) {
            const currentToken = localStorage.getItem('token');
            
            if (currentToken && currentToken !== 'null' && currentToken !== 'undefined') {
                isShowingAuthAlert = true;
                try {
                    // Check if the token is truly dead by trying profile one more time
                    // but silently and with a clean path. 
                    const cleanBaseURL = baseURL?.endsWith('/') ? baseURL.slice(0, -1) : baseURL;
                    await axios.get(`${cleanBaseURL}/auth/profil`, {
                        headers: { Authorization: `Bearer ${currentToken}` }
                    });
                    
                    // If it succeeds, the 401 was a fluke or for a different reason
                    isShowingAuthAlert = false;
                    return Promise.reject(error);
                } catch (retryError) {
                    // If the profile check also fails with 401, then it's really dead.
                    if (retryError.response?.status === 401) {
                        localStorage.removeItem('token');
                        await showAlert.confirm(
                            'Sesi berakhir',
                            'Silakan login kembali untuk melanjutkan.',
                            'Ke Halaman Login'
                        );
                        window.location.href = '/login';
                    } else {
                        // Different error during retry, don't force logout yet
                        isShowingAuthAlert = false;
                        return Promise.reject(error);
                    }
                } finally {
                    isShowingAuthAlert = false;
                }
            } else if (window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
        }

        return Promise.reject(error);
    }
);

export default api;
