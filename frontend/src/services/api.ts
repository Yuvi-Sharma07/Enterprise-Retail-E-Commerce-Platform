import axios from 'axios';

/** True in the static demo build (GitHub Pages, Vercel), where requests are answered in the browser. */
export const IS_DEMO = import.meta.env.VITE_DEMO === 'true';

// The demo serves product images next to the app, so it defaults to the app's own base path.
export const API_BASE_URL =
  import.meta.env.VITE_API_URL || (IS_DEMO ? import.meta.env.BASE_URL.replace(/\/$/, '') : 'http://localhost:8080');

const API = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

if (IS_DEMO) {
  // Loaded lazily, so the regular app never downloads the demo data.
  API.defaults.adapter = async (config) => (await import('../demo/mockApi')).demoAdapter(config);
}

// Request interceptor to inject JWT Access Token
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token refresh on 401
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = localStorage.getItem('refreshToken');

      if (refreshToken) {
        try {
          const res = await axios.post(
            `${API_BASE_URL}/api/auth/refresh-token`,
            {
              refreshToken,
            }
          );

          if (res.status === 200) {
            const { accessToken, refreshToken: newRefreshToken } = res.data;

            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('refreshToken', newRefreshToken);

            originalRequest.headers.Authorization = `Bearer ${accessToken}`;

            return API(originalRequest);
          }
        } catch (refreshError) {
          console.error("Token refresh failed", refreshError);

          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');

          window.location.href = `${import.meta.env.BASE_URL}login`;
        }
      }
    }

    return Promise.reject(error);
  }
);

export default API;