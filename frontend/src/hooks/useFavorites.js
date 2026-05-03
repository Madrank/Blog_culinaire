import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
const FAV_BASE = import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:5000/api/favorites' : '/api/favorites');
const API = axios.create({ baseURL: FAV_BASE });
export function useFavorites() {
  const [userId] = useState(() => { let id = localStorage.getItem('userId'); if (!id) { id = crypto.randomUUID(); localStorage.setItem('userId', id); } return id; });
  const [favorites, setFavorites] = useState(new Set());
  useEffect(() => {
    const local = JSON.parse(localStorage.getItem('favorites') || '[]');
    setFavorites(new Set(local));
    API.get(`/${userId}`).then(r => { const ids = r.data.map(x => x._id || x); setFavorites(new Set(ids)); localStorage.setItem('favorites', JSON.stringify(ids)); }).catch(() => {});
  }, [userId]);
  const toggle = useCallback(async (recipeId) => {
    setFavorites(prev => { const n = new Set(prev); n.has(recipeId) ? n.delete(recipeId) : n.add(recipeId); localStorage.setItem('favorites', JSON.stringify(Array.from(n))); return n; });
    await API.post('/toggle', { userId, recipeId }).catch(console.warn);
  }, [userId]);
  return { favorites: Array.from(favorites), toggle, isFavorite: useCallback(id => favorites.has(id), [favorites]) };
}
