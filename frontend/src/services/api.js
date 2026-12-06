import axios from 'axios';
import { mockApi } from './mockFallback';

export const USE_LOCAL_MOCK = import.meta.env.VITE_USE_LOCAL_MOCK === 'true';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' }
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('rv_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const api = {
  async login(payload) {
    if (USE_LOCAL_MOCK) return mockApi.login(payload);
    const { data } = await client.post('/auth/login', payload);
    return data;
  },

  async register(payload) {
    if (USE_LOCAL_MOCK) return mockApi.register(payload);
    const { data } = await client.post('/auth/register', payload);
    return data;
  },

  async searchDonors(params) {
    if (USE_LOCAL_MOCK) return mockApi.searchDonors(params);
    const { data } = await client.get('/donors/search', { params });
    return data;
  },

  async getDonor(id) {
    if (USE_LOCAL_MOCK) return mockApi.getDonor(id);
    const { data } = await client.get(`/donors/${id}`);
    return data;
  },

  async updateAvailability(id, available) {
    if (USE_LOCAL_MOCK) return mockApi.updateAvailability(id, available);
    const { data } = await client.patch(`/donors/${id}/availability`, { available });
    return data;
  },

  async listRequests(params) {
    if (USE_LOCAL_MOCK) return mockApi.listRequests(params);
    const { data } = await client.get('/requests', { params });
    return data;
  },

  async createRequest(payload) {
    if (USE_LOCAL_MOCK) return mockApi.createRequest(payload);
    const { data } = await client.post('/requests', payload);
    return data;
  },

  async updateRequestStatus(id, payload) {
    if (USE_LOCAL_MOCK) return mockApi.updateRequestStatus(id, payload);
    const { data } = await client.patch(`/requests/${id}/status`, payload);
    return data;
  },

  async listBanks() {
    if (USE_LOCAL_MOCK) return mockApi.listBanks();
    const { data } = await client.get('/banks');
    return data;
  }
};
