import axios from 'axios';

// Get API URL from env variables
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Generate or retrieve persistent anonymous User ID
// Auth Helpers
const getToken = () => localStorage.getItem('supportgenie_token');

const apiClient = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
    'Bypass-Tunnel-Reminder': 'true'
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const api = {
  getToken,
  setToken: (token) => localStorage.setItem('supportgenie_token', token),
  clearToken: () => localStorage.removeItem('supportgenie_token'),
  
  // Health
  getHealth: async () => {
    const response = await apiClient.get('/health');
    return response.data;
  },

  // Users & Preferences
  registerUser: async (name, email, password) => {
    const response = await apiClient.post('/users/register', { name, email, password });
    return response.data;
  },
  loginUser: async (email, password) => {
    const response = await apiClient.post('/users/login', { email, password });
    return response.data;
  },
  getCurrentUser: async () => {
    const response = await apiClient.get('/users/me');
    return response.data;
  },
  updatePreferences: async (preferences) => {
    const response = await apiClient.patch('/users/preferences', preferences);
    return response.data;
  },

  // Conversations
  getConversations: async (search = '') => {
    const response = await apiClient.get(`/conversations${search ? `?search=${encodeURIComponent(search)}` : ''}`);
    return response.data;
  },
  createConversation: async (title = 'New Conversation') => {
    const response = await apiClient.post('/conversations', { title });
    return response.data;
  },
  getConversationDetails: async (conversationId) => {
    const response = await apiClient.get(`/conversations/${conversationId}`);
    return response.data;
  },
  updateConversation: async (conversationId, fields) => {
    const response = await apiClient.patch(`/conversations/${conversationId}`, fields);
    return response.data;
  },
  deleteConversation: async (conversationId) => {
    const response = await apiClient.delete(`/conversations/${conversationId}`);
    return response.data;
  },

  // Chat
  sendMessage: async (conversationId, content, attachments = []) => {
    const response = await apiClient.post('/chat', {
      conversation_id: conversationId,
      content,
      attachments,
    });
    return response.data;
  },
  // Streaming url helper for EventSource / Fetch streaming
  getStreamUrl: () => `${API_URL}/api/chat/stream`,

  // Documents
  getDocuments: async () => {
    const response = await apiClient.get('/documents');
    return response.data;
  },
  uploadDocument: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post('/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
  deleteDocument: async (documentId) => {
    const response = await apiClient.delete(`/documents/${documentId}`);
    return response.data;
  },
  summarizeDocument: async (documentId) => {
    const response = await apiClient.post(`/documents/${documentId}/summarize`);
    return response.data;
  },
  askDocument: async (documentId, query) => {
    const response = await apiClient.post(`/documents/${documentId}/ask`, { query });
    return response.data;
  },

  // Memory
  getMemories: async () => {
    const response = await apiClient.get('/memory');
    return response.data;
  },
  addMemory: async (text, category = 'preferences') => {
    const response = await apiClient.post('/memory', { text, category });
    return response.data;
  },
  deleteMemory: async (memoryId) => {
    const response = await apiClient.delete(`/memory/${memoryId}`);
    return response.data;
  },
  clearAllMemories: async () => {
    const response = await apiClient.delete('/memory');
    return response.data;
  },

  // Tools (Direct calls for debugging)
  calculate: async (expression) => {
    const response = await apiClient.post('/tools/calculate', { expression });
    return response.data;
  },
  webSearch: async (query) => {
    const response = await apiClient.post('/tools/web-search', { query });
    return response.data;
  },
  weather: async (location) => {
    const response = await apiClient.post('/tools/weather', { location });
    return response.data;
  },
};
export default api;
