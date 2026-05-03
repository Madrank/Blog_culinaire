// frontend/src/api.js
import axios from 'axios';

// Détection automatique de l'URL API (local vs prod)
const BASE_URL = import.meta.env.VITE_API_URL || 
  (window.location.hostname === 'localhost' 
    ? 'http://localhost:5000/api/recipes' 
    : '/api/recipes');

const FAVORITES_BASE = import.meta.env.VITE_API_URL || 
  (window.location.hostname === 'localhost' 
    ? 'http://localhost:5000/api/favorites' 
    : '/api/favorites');

// Instance Axios principale (recettes)
const API = axios.create({ baseURL: BASE_URL });

// Instance Axios pour favoris
const FAV_API = axios.create({ baseURL: FAVORITES_BASE });

// Interceptor : ajouter le token admin + gérer FormData
API.interceptors.request.use(config => {
  const token = localStorage.getItem('adminToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // Pour FormData, laisser Axios définir le boundary automatiquement
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

FAV_API.interceptors.request.use(config => {
  const token = localStorage.getItem('adminToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 📦 Recettes - CRUD complet
export const getRecipes = (params) => API.get('', { params });
export const getRecipe = (id) => API.get(`/${id}`);
export const createRecipe = (data) => API.post('', data);
export const updateRecipe = (id, data) => API.put(`/${id}`, data);
export const deleteRecipe = (id) => API.delete(`/${id}`); // ← NOUVEAU

// 🔐 Admin
export const loginAdmin = (password) => API.post('/admin/login', { password });

// ⭐ Notation
export const rateRecipe = (id, data) => API.post(`/${id}/rate`, data);

// 🏷️ Tags
export const getTags = () => API.get('/tags');

// 📊 Stats admin
export const getAdminStats = () => API.get('/admin/stats');

// ❤️ Favoris
export const getFavorites = (userId) => FAV_API.get(`/${userId}`);
export const toggleFavorite = (recipeId) => {
  const userId = localStorage.getItem('userId') || crypto.randomUUID();
  return FAV_API.post('/toggle', { userId, recipeId });
};