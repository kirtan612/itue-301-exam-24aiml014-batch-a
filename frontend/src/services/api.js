import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('medislot_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const requestUrl = error.config?.url || '';
      if (!requestUrl.includes('/auth/login') && !requestUrl.includes('/auth/register')) {
        localStorage.removeItem('medislot_token');
        localStorage.removeItem('medislot_user');
        window.dispatchEvent(new Event('medislot:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  getPatients: () => api.get('/auth/patients'),
};

export const doctorApi = {
  getAll: () => api.get('/doctors'),
  create: (payload) => api.post('/doctors', payload),
  update: (id, payload) => api.patch(`/doctors/${id}`, payload),
};

export const appointmentApi = {
  create: (payload) => api.post('/appointments', payload),
  getMy: (params = {}) => api.get('/appointments/my', { params }),
  getAll: () => api.get('/appointments'),
  cancel: (id) => api.patch(`/appointments/${id}/cancel`),
  updateStatus: (id, status) => api.patch(`/appointments/${id}/status`, { status }),
};

export default api;
