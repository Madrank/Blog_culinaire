import os
from pathlib import Path

def write_file(path, content):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content.strip() + '\n')
    print(f"✅ {path}")

# ================= BACKEND =================
write_file('backend/.env', """PORT=5000
MONGO_URI=mongodb://localhost:27017/blog-culinaire
JWT_SECRET=changez_ce_secret_ultra_long
ADMIN_PASSWORD=admin123
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
SENTRY_DSN_BACKEND=https://your-dsn-backend@ingest.sentry.io/123
CORS_ORIGIN=http://localhost:5173""")

write_file('backend/package.json', """{
  "name": "blog-culinaire-backend",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "node --watch server.js",
    "start": "node server.js",
    "migrate": "node scripts/migrate-descriptions.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "mongoose": "^8.0.0",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "jsonwebtoken": "^9.0.2",
    "bcryptjs": "^2.4.3",
    "multer": "^1.4.5-lts.1",
    "cloudinary": "^2.0.0",
    "@sentry/node": "^7.110.0",
    "@sentry/profiling-node": "^7.110.0"
  }
}""")

write_file('backend/models/Recipe.js', """import mongoose from 'mongoose';

const recipeSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: String,
  markdownContent: String,
  ingredients: [{ type: String }],
  steps: [{ type: String }],
  prepTime: Number, cookTime: Number, servings: Number,
  category: { type: String, enum: ['Entrée', 'Plat', 'Dessert', 'Boisson', 'Autre'], default: 'Autre' },
  tags: [{ type: String, trim: true }],
  imageUrl: { type: String, default: 'https://via.placeholder.com/800x500?text=Recette' },
  ratings: [{ userId: String, value: { type: Number, min: 1, max: 5 } }],
  averageRating: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
  views: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Recipe', recipeSchema);""")

write_file('backend/models/Favorite.js', """import mongoose from 'mongoose';
const favoriteSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  recipeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', required: true }
}, { timestamps: true });
favoriteSchema.index({ userId: 1, recipeId: 1 }, { unique: true });
export default mongoose.model('Favorite', favoriteSchema);""")

write_file('backend/config/cloudinary.js', """import { v2 as cloudinary } from 'cloudinary';
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});
export default cloudinary;""")

write_file('backend/routes/recipes.js', """import { Router } from 'express';
import multer from 'multer';
import Recipe from '../models/Recipe.js';
import Favorite from '../models/Favorite.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import cloudinary from '../config/cloudinary.js';
import dotenv from 'dotenv';
dotenv.config();

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const authAdmin = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token requis' });
  try { req.admin = jwt.verify(token, process.env.JWT_SECRET); next(); }
  catch { res.status(403).json({ error: 'Token invalide' }); }
};

const parseFields = (fields) => ({
  ...fields,
  prepTime: Number(fields.prepTime) || 0,
  cookTime: Number(fields.cookTime) || 0,
  servings: Number(fields.servings) || 1,
  ingredients: typeof fields.ingredients === 'string' ? fields.ingredients.split('\\n').filter(Boolean) : (fields.ingredients || []),
  steps: typeof fields.steps === 'string' ? fields.steps.split('\\n').filter(Boolean) : (fields.steps || []),
  tags: typeof fields.tags === 'string' ? fields.tags.split(',').map(t=>t.trim()).filter(Boolean) : (fields.tags || [])
});

router.post('/admin/login', async (req, res) => {
  const { password } = req.body;
  const match = await bcrypt.compare(password, process.env.ADMIN_PASSWORD);
  if (!match) return res.status(401).json({ error: 'Mot de passe incorrect' });
  const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token });
});

router.get('/', async (req, res) => {
  const { q, category, tag, page = 1, limit = 9 } = req.query;
  const filter = {};
  if (q) filter.title = { $regex: q, $options: 'i' };
  if (category) filter.category = category;
  if (tag) filter.tags = tag;
  const pageNum = parseInt(page), limitNum = parseInt(limit);
  const total = await Recipe.countDocuments(filter);
  const recipes = await Recipe.find(filter).sort({ createdAt: -1 }).skip((pageNum-1)*limitNum).limit(limitNum);
  res.json({ recipes, total, page: pageNum, pages: Math.ceil(total/limitNum) });
});

const incrementViews = async (req, res, next) => { await Recipe.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }); next(); };

router.get('/:id', incrementViews, async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ error: 'Recette introuvable' });
  res.json(recipe);
});

router.post('/:id/rate', async (req, res) => {
  const { userId, value } = req.body;
  if (!userId || value < 1 || value > 5) return res.status(400).json({ error: 'Note invalide' });
  const recipe = await Recipe.findById(req.params.id);
  const existing = recipe.ratings.find(r => r.userId === userId);
  if (existing) existing.value = value; else { recipe.ratings.push({ userId, value }); recipe.ratingCount++; }
  recipe.averageRating = recipe.ratings.reduce((s, r) => s + r.value, 0) / recipe.ratings.length;
  await recipe.save();
  res.json({ averageRating: recipe.averageRating, ratingCount: recipe.ratingCount });
});

router.get('/tags', async (req, res) => { res.json(await Recipe.distinct('tags').sort()); });

router.get('/admin/stats', authAdmin, async (req, res) => {
  const total = await Recipe.countDocuments();
  const totalViews = (await Recipe.aggregate([{ $group: { _id: null, sum: { $sum: '$views' } } }])[0]?.sum) || 0;
  const topRecipes = await Recipe.find().sort({ views: -1, averageRating: -1 }).limit(5).select('title views averageRating category');
  const recent = await Recipe.find().sort({ createdAt: -1 }).limit(5).select('title createdAt views');
  res.json({ total, totalViews, topRecipes, recent });
});

router.post('/', authAdmin, upload.single('image'), async (req, res) => {
  let imageUrl = req.body.imageUrl || 'https://via.placeholder.com/800x500?text=Recette';
  if (req.file) {
    const b64 = Buffer.from(req.file.buffer).toString('base64');
    const result = await cloudinary.uploader.upload(`${req.file.mimetype};base64,${b64}`, { folder: 'blog-culinaire', transformation: [{ width: 1200, crop: 'limit', quality: 'auto:good' }] });
    imageUrl = result.secure_url;
  }
  res.status(201).json(await Recipe.create({ ...parseFields(req.body), imageUrl }));
});

router.put('/:id', authAdmin, upload.single('image'), async (req, res) => {
  const updates = parseFields(req.body);
  if (req.file) {
    const b64 = Buffer.from(req.file.buffer).toString('base64');
    const result = await cloudinary.uploader.upload(`${req.file.mimetype};base64,${b64}`, { folder: 'blog-culinaire', transformation: [{ width: 1200, crop: 'limit', quality: 'auto:good' }] });
    updates.imageUrl = result.secure_url;
  }
  const recipe = await Recipe.findByIdAndUpdate(req.params.id, updates, { new: true });
  if (!recipe) return res.status(404).json({ error: 'Recette introuvable' });
  res.json(recipe);
});

router.delete('/:id', authAdmin, async (req, res) => { await Recipe.findByIdAndDelete(req.params.id); res.json({ message: 'Supprimé' }); });

export default router;""")

write_file('backend/routes/favorites.js', """import { Router } from 'express';
import Favorite from '../models/Favorite.js';
const router = Router();
router.post('/toggle', async (req, res) => {
  const { userId, recipeId } = req.body;
  if (!userId || !recipeId) return res.status(400).json({ error: 'userId et recipeId requis' });
  const existing = await Favorite.findOne({ userId, recipeId });
  if (existing) { await existing.deleteOne(); res.json({ action: 'removed' }); }
  else { await Favorite.create({ userId, recipeId }); res.json({ action: 'added' }); }
});
router.get('/:userId', async (req, res) => {
  const favs = await Favorite.find({ userId: req.params.userId }).populate('recipeId');
  res.json(favs.map(f => f.recipeId).filter(Boolean));
});
export default router;""")

write_file('backend/scripts/migrate-descriptions.js', """import mongoose from 'mongoose'; import dotenv from 'dotenv'; import Recipe from '../models/Recipe.js';
dotenv.config();
const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const recipes = await Recipe.find({ $or: [{ markdownContent: { $exists: false } }, { markdownContent: null }] });
    let updated = 0;
    for (const r of recipes) { r.markdownContent = r.description || ''; await r.save(); updated++; }
    console.log(`✅ ${updated} recette(s) migrées.`); process.exit(0);
  } catch (e) { console.error('❌', e); process.exit(1); }
}; run();""")

write_file('backend/server.js', """import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import * as Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';
import recipeRoutes from './routes/recipes.js';
import favoriteRoutes from './routes/favorites.js';
import bcrypt from 'bcryptjs';

dotenv.config();

if (process.env.NODE_ENV === 'production' && process.env.SENTRY_DSN_BACKEND) {
  Sentry.init({ dsn: process.env.SENTRY_DSN_BACKEND, integrations: [nodeProfilingIntegration()], tracesSampleRate: 0.5 });
}

const app = express();
app.use(Sentry.Handlers.requestHandler());
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());
app.use(Sentry.Handlers.tracingHandler());

const initAdmin = async () => {
  if (!process.env.ADMIN_PASSWORD.startsWith('$2')) {
    process.env.ADMIN_PASSWORD = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
  }
};

mongoose.connect(process.env.MONGO_URI)
  .then(() => { console.log('✅ MongoDB connecté'); initAdmin(); })
  .catch(err => console.error('❌ MongoDB:', err));

app.use('/api/recipes', recipeRoutes);
app.use('/api/favorites', favoriteRoutes);

app.get('/api/status', async (req, res) => {
  const status = { api: 'ok', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected', cloudinary: process.env.CLOUDINARY_CLOUD_NAME ? 'configured' : 'missing', timestamp: new Date().toISOString() };
  res.status(status.db === 'connected' ? 200 : 503).json(status);
});

app.use(Sentry.Handlers.errorHandler());
app.listen(process.env.PORT, () => console.log(`🚀 Backend: http://localhost:${process.env.PORT}`));""")

# ================= FRONTEND =================
write_file('frontend/package.json', """{
  "name": "blog-culinaire-frontend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": { "dev": "vite", "build": "vite build", "preview": "vite preview" },
  "dependencies": {
    "react": "^18.2.0", "react-dom": "^18.2.0", "react-router-dom": "^6.20.0",
    "axios": "^1.6.2", "@uiw/react-md-editor": "^4.0.0", "react-markdown": "^9.0.0",
    "remark-gfm": "^4.0.0", "@giscus/react": "^3.0.0", "html2pdf.js": "^0.10.1",
    "recharts": "^2.10.3", "@sentry/react": "^7.110.0", "@sentry/browser": "^7.110.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.0", "autoprefixer": "^10.4.16", "postcss": "^8.4.32",
    "tailwindcss": "^3.3.6", "vite": "^5.0.0"
  }
}""")

write_file('frontend/vite.config.js', """import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()], server: { port: 5173 } });""")

write_file('frontend/tailwind.config.js', """export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: 'class',
  theme: { extend: { colors: { primary: '#d97706', secondary: '#f59e0b' } } },
  plugins: [],
}""")

write_file('frontend/postcss.config.js', """export default { plugins: { tailwindcss: {}, autoprefixer: {} } }""")

write_file('frontend/index.html', """<!DOCTYPE html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Blog Culinaire</title>
  </head>
  <body class="bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200">
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>""")

write_file('frontend/src/index.css', """@tailwind base;
@tailwind components;
@tailwind utilities;""")

write_file('frontend/src/api.js', """import axios from 'axios';
const BASE = import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:5000/api/recipes' : '/api/recipes');
const FAV_BASE = import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:5000/api/favorites' : '/api/favorites');
const API = axios.create({ baseURL: BASE });
API.interceptors.request.use(c => {
  const t = localStorage.getItem('adminToken');
  if (t) c.headers.Authorization = `Bearer ${t}`;
  if (c.data instanceof FormData) delete c.headers['Content-Type'];
  return c;
});
export const getRecipes = p => API.get('', { params: p });
export const getRecipe = id => API.get(`/${id}`);
export const createRecipe = d => API.post('', d);
export const updateRecipe = (id,d) => API.put(`/${id}`, d);
export const deleteRecipe = id => API.delete(`/${id}`);
export const loginAdmin = p => API.post('/admin/login', { password: p });
export const rateRecipe = (id,d) => API.post(`/${id}/rate`, d);
export const getTags = () => API.get('/tags');
export const getAdminStats = () => API.get('/admin/stats');
export const toggleFav = async (id) => {
  const API_F = axios.create({ baseURL: FAV_BASE });
  const t = localStorage.getItem('adminToken');
  if(t) API_F.defaults.headers.Authorization = `Bearer ${t}`;
  return API_F.post('/toggle', { userId: localStorage.getItem('userId'), recipeId: id });
};""")

write_file('frontend/src/context/ThemeContext.jsx', """import { createContext, useContext, useEffect, useState } from 'react';
const ThemeContext = createContext();
export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'light';
    const s = localStorage.getItem('theme');
    return s || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  });
  useEffect(() => { localStorage.setItem('theme', theme); document.documentElement.classList.toggle('dark', theme === 'dark'); }, [theme]);
  return <ThemeContext.Provider value={{ theme, toggle: () => setTheme(p => p === 'light' ? 'dark' : 'light') }}>{children}</ThemeContext.Provider>;
};
export const useTheme = () => useContext(ThemeContext);""")

write_file('frontend/src/hooks/useFavorites.js', """import { useState, useEffect, useCallback } from 'react';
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
}""")

write_file('frontend/src/components/Navbar.jsx', """import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
export default function Navbar() {
  const { theme, toggle } = useTheme();
  return (
    <nav className="bg-white dark:bg-gray-800 shadow sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        <Link to="/" className="text-2xl font-bold text-primary">🍳 Blog Culinaire</Link>
        <div className="flex items-center gap-4">
          <Link to="/" className="hover:text-primary">Accueil</Link>
          <Link to="/archive" className="hover:text-primary">Archives</Link>
          <Link to="/favorites" className="hover:text-primary">Favoris</Link>
          <Link to="/status" className="hover:text-primary">Statut</Link>
          <Link to="/admin" className="hover:text-primary">Admin</Link>
          <button onClick={toggle} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition">{theme === 'dark' ? '☀️' : '🌙'}</button>
        </div>
      </div>
    </nav>
  );
}""")

write_file('frontend/src/components/RecipeCard.jsx', """import { Link } from 'react-router-dom';
import { useFavorites } from '../hooks/useFavorites';
export default function RecipeCard({ recipe }) {
  const { toggle, isFavorite } = useFavorites();
  const fav = isFavorite(recipe._id);
  return (
    <div className="group relative bg-white dark:bg-gray-800 rounded-xl shadow hover:shadow-lg transition">
      <Link to={`/recipe/${recipe._id}`} className="block">
        <img src={recipe.imageUrl} alt={recipe.title} className="w-full h-48 object-cover rounded-t-xl" />
        <div className="p-4">
          <span className="text-xs font-semibold text-secondary uppercase">{recipe.category}</span>
          <h3 className="text-lg font-bold mt-1 group-hover:text-primary transition dark:text-white">{recipe.title}</h3>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-2 line-clamp-2">{recipe.description}</p>
          <div className="flex gap-4 mt-3 text-xs text-gray-400 dark:text-gray-500">
            <span>⏱️ {recipe.prepTime + recipe.cookTime} min</span><span>👥 {recipe.servings} pers.</span>
          </div>
        </div>
      </Link>
      <button onClick={() => toggle(recipe._id)} className="absolute top-3 right-3 p-2 bg-white/90 dark:bg-gray-700/90 backdrop-blur rounded-full shadow hover:scale-110 transition">
        <span className={`text-xl ${fav ? 'text-red-500' : 'text-gray-400 dark:text-gray-500'}`}>{fav ? '❤️' : '🤍'}</span>
      </button>
    </div>
  );
}""")

write_file('frontend/src/components/RecipeForm.jsx', """import { useState } from 'react';
import MDEditor from '@uiw/react-md-editor';
export default function RecipeForm({ onSubmit }) {
  const [form, setForm] = useState({ title: '', markdownContent: '', ingredients: '', steps: '', prepTime: 0, cookTime: 0, servings: 1, category: 'Plat', tags: '', imageUrl: '' });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const handleFile = e => { const f = e.target.files[0]; if (f) { setFile(f); setPreview(URL.createObjectURL(f)); } };
  const submit = e => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k,v]) => fd.append(k, v));
    if (file) fd.append('image', file);
    onSubmit(fd);
  };
  return (
    <form onSubmit={submit} className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow space-y-5">
      <input className="w-full px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" placeholder="Titre" required value={form.title} onChange={e => setForm({...form, title: e.target.value})} />
      <div className="border rounded-lg overflow-hidden dark:border-gray-600">
        <p className="bg-gray-100 dark:bg-gray-700 px-4 py-2 text-sm font-medium dark:text-gray-200">📝 Contenu (Markdown)</p>
        <div data-color-mode="light" className="dark:data-color-mode-dark">
          <MDEditor value={form.markdownContent} onChange={v => setForm({...form, markdownContent: v || ''})} preview="edit" height={250} />
        </div>
      </div>
      <textarea className="w-full px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" placeholder="Ingrédients (1 par ligne)" value={form.ingredients} onChange={e => setForm({...form, ingredients: e.target.value})} />
      <textarea className="w-full px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" placeholder="Étapes (1 par ligne)" value={form.steps} onChange={e => setForm({...form, steps: e.target.value})} />
      <div className="grid grid-cols-3 gap-4">
        <input type="number" placeholder="Prép. (min)" className="px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" value={form.prepTime} onChange={e => setForm({...form, prepTime: +e.target.value})} />
        <input type="number" placeholder="Cuisson (min)" className="px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" value={form.cookTime} onChange={e => setForm({...form, cookTime: +e.target.value})} />
        <input type="number" placeholder="Portions" className="px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" value={form.servings} onChange={e => setForm({...form, servings: +e.target.value})} />
      </div>
      <select className="w-full px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
        <option>Entrée</option><option>Plat</option><option>Dessert</option><option>Boisson</option><option>Autre</option>
      </select>
      <input className="w-full px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" placeholder="Tags (ex: végan, rapide, sans gluten)" value={form.tags} onChange={e => setForm({...form, tags: e.target.value})} />
      <div className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center">
        <label className="cursor-pointer block">
          <span className="text-sm text-gray-600 dark:text-gray-400">📷 Glissez une image ou cliquez</span>
          <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
        </label>
        {preview && <img src={preview} alt="Aperçu" className="mt-3 mx-auto h-40 object-cover rounded shadow" />}
      </div>
      <button type="submit" className="w-full bg-primary text-white py-2 rounded hover:opacity-90 transition">Publier</button>
    </form>
  );
}""")

write_file('frontend/src/components/Comments.jsx', """import Giscus from '@giscus/react';
export default function Comments() {
  return (
    <div className="mt-12 border-t dark:border-gray-700 pt-8">
      <h3 className="text-xl font-semibold mb-4 dark:text-white">💬 Discussions</h3>
      <Giscus repo="VOTRE_GITHUB/VOTRE_REPO" repoId="R_XXXXXXXXXXXXXX" category="Recettes" categoryId="DIC_XXXXXXXXXXXXXX" mapping="pathname" strict="1" reactionsEnabled="1" emitMetadata="0" inputPosition="top" theme="light" lang="fr" loading="lazy" />
      <p className="text-xs text-gray-400 mt-2">Configurez les identifiants sur <a href="https://giscus.app/fr" target="_blank" className="underline">giscus.app</a></p>
    </div>
  );
}""")

write_file('frontend/src/components/RatingStars.jsx', """import { useState } from 'react';
import { rateRecipe } from '../api';
export default function RatingStars({ recipeId, initialAvg = 0, initialCount = 0 }) {
  const userId = localStorage.getItem('userId') || crypto.randomUUID();
  const [avg, setAvg] = useState(initialAvg); const [count, setCount] = useState(initialCount);
  const [hover, setHover] = useState(0); const [userVal, setUserVal] = useState(0);
  const submit = async (val) => {
    setUserVal(val);
    try { const { data } = await rateRecipe(recipeId, { userId, value: val }); setAvg(data.averageRating); setCount(data.ratingCount); } catch (e) { console.error(e); }
  };
  return (
    <div className="flex items-center gap-2 mt-2">
      <div className="flex">{[1,2,3,4,5].map(s => <button key={s} onClick={() => submit(s)} onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(userVal)} className="text-2xl focus:outline-none transition hover:scale-110">{(hover || userVal) >= s ? '⭐' : '☆'}</button>)}</div>
      <span className="text-sm text-gray-500 dark:text-gray-400">{avg.toFixed(1)} ({count} avis)</span>
    </div>
  );
}""")

write_file('frontend/src/components/PDFExportButton.jsx', """import html2pdf from 'html2pdf.js';
export default function PDFExportButton({ title, targetRef }) {
  const handleExport = () => {
    const opt = { margin: 10, filename: `${title.replace(/\\s+/g, '_')}_recette.pdf`, image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2, useCORS: true, letterRendering: true }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } };
    html2pdf().set(opt).from(targetRef.current).save();
  };
  return <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition shadow">📄 Exporter PDF</button>;
}""")

write_file('frontend/src/pages/Home.jsx', """import { useState, useEffect } from 'react';
import { getRecipes } from '../api';
import RecipeCard from '../components/RecipeCard';
export default function Home() {
  const [recipes, setRecipes] = useState([]); const [search, setSearch] = useState(''); const [category, setCategory] = useState('');
  useEffect(() => { const t = setTimeout(async () => { const res = await getRecipes({ q: search, category }); setRecipes(res.data.recipes); }, 400); return () => clearTimeout(t); }, [search, category]);
  return (
    <>
      <h1 className="text-3xl font-bold text-center mb-6 dark:text-white">🍽️ Découvrez nos recettes</h1>
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <input placeholder="Rechercher..." className="flex-1 px-4 py-2 border dark:border-gray-600 rounded-lg dark:bg-gray-800 dark:text-white" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="px-4 py-2 border dark:border-gray-600 rounded-lg dark:bg-gray-800 dark:text-white" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">Toutes catégories</option><option>Entrée</option><option>Plat</option><option>Dessert</option><option>Boisson</option>
        </select>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">{recipes.map(r => <RecipeCard key={r._id} recipe={r} />)}</div>
    </>
  );
}""")

write_file('frontend/src/pages/RecipeDetail.jsx', """import { useParams } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { getRecipe } from '../api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Comments from '../components/Comments';
import RatingStars from '../components/RatingStars';
import PDFExportButton from '../components/PDFExportButton';
export default function RecipeDetail() {
  const { id } = useParams(); const [recipe, setRecipe] = useState(null); const contentRef = useRef(null);
  useEffect(() => { getRecipe(id).then(r => setRecipe(r.data)); }, [id]);
  if (!recipe) return <p className="text-center py-20 animate-pulse">Chargement...</p>;
  return (
    <div className="max-w-4xl mx-auto" ref={contentRef}>
      <img src={recipe.imageUrl} alt={recipe.title} className="w-full h-80 object-cover rounded-xl mb-6 shadow-lg" />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
        <h1 className="text-3xl font-bold dark:text-white">{recipe.title}</h1>
        <PDFExportButton title={recipe.title} targetRef={contentRef} />
      </div>
      <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-500 dark:text-gray-400 mb-6">
        <span>🥄 {recipe.prepTime} min prép.</span><span>🔥 {recipe.cookTime} min cuisson</span><span>👥 {recipe.servings} portions</span>
        <span className="bg-secondary/20 text-secondary px-2 py-0.5 rounded font-medium">{recipe.category}</span>
      </div>
      <RatingStars recipeId={recipe._id} initialAvg={recipe.averageRating} initialCount={recipe.ratingCount} />
      <div className="mt-8 prose prose-lg max-w-none prose-headings:text-gray-800 dark:prose-headings:text-white prose-a:text-primary dark:prose-p:text-gray-300">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{recipe.markdownContent || recipe.description}</ReactMarkdown>
      </div>
      <div className="mt-10 bg-gray-50 dark:bg-gray-800/50 p-6 rounded-xl border dark:border-gray-700">
        <h2 className="text-xl font-semibold mb-3 dark:text-white">📦 Ingrédients</h2>
        <ul className="grid sm:grid-cols-2 gap-2 list-disc pl-5 dark:text-gray-300">{(recipe.ingredients || []).map((ing, i) => <li key={i}>{ing}</li>)}</ul>
      </div>
      <Comments />
    </div>
  );
}""")

write_file('frontend/src/pages/Archive.jsx', """import { useState, useEffect } from 'react';
import { getRecipes, getTags } from '../api';
import RecipeCard from '../components/RecipeCard';
export default function Archive() {
  const [recipes, setRecipes] = useState([]); const [tags, setTags] = useState([]);
  const [page, setPage] = useState(1); const [pages, setPages] = useState(1); const [activeTag, setActiveTag] = useState('');
  useEffect(() => { getTags().then(r => setTags(r.data)); }, []);
  useEffect(() => { getRecipes({ page, tag: activeTag, limit: 9 }).then(r => { setRecipes(r.data.recipes); setPages(r.data.pages); }); }, [page, activeTag]);
  return (
    <div>
      <h1 className="text-3xl font-bold mb-6 dark:text-white">📚 Archives & Tags</h1>
      <div className="flex flex-wrap gap-2 mb-8">
        <button onClick={() => { setActiveTag(''); setPage(1); }} className={`px-3 py-1 rounded-full border transition ${!activeTag ? 'bg-primary text-white border-primary' : 'bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-200'}`}>Tous</button>
        {tags.map(t => <button key={t} onClick={() => { setActiveTag(t); setPage(1); }} className={`px-3 py-1 rounded-full border transition ${activeTag === t ? 'bg-primary text-white border-primary' : 'bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-200'}`}>{t}</button>)}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">{recipes.map(r => <RecipeCard key={r._id} recipe={r} />)}</div>
      {pages > 1 && <div className="flex justify-center gap-2 mt-8">{Array.from({ length: pages }, (_, i) => i + 1).map(p => <button key={p} onClick={() => setPage(p)} className={`w-10 h-10 rounded-lg font-medium transition ${page === p ? 'bg-primary text-white' : 'bg-white dark:bg-gray-800 border hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-200'}`}>{p}</button>)}</div>}
    </div>
  );
}""")

write_file('frontend/src/pages/Favorites.jsx', """import { useFavorites } from '../hooks/useFavorites';
import { getRecipe } from '../api';
import { useEffect, useState } from 'react';
import RecipeCard from '../components/RecipeCard';
export default function Favorites() {
  const { favorites } = useFavorites(); const [recipes, setRecipes] = useState([]); const [loading, setLoading] = useState(true);
  useEffect(() => { if (favorites.length === 0) { setLoading(false); return; } Promise.all(favorites.map(id => getRecipe(id).catch(() => null))).then(res => setRecipes(res.filter(Boolean).map(r => r.data))).finally(() => setLoading(false)); }, [favorites]);
  if (loading) return <p className="text-center py-10">Chargement...</p>;
  if (recipes.length === 0) return <p className="text-center py-10 text-gray-500 dark:text-gray-400">Aucun favori enregistré 🤍</p>;
  return ( <div><h1 className="text-3xl font-bold mb-6 dark:text-white">❤️ Mes Favoris</h1><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">{recipes.map(r => <RecipeCard key={r._id} recipe={r} />)}</div></div> );
}""")

write_file('frontend/src/pages/Status.jsx', """import { useState, useEffect } from 'react';
import axios from 'axios';
const StatusIndicator = ({ label, value }) => {
  const isOk = value === 'connected' || value === 'configured' || value === 'ok';
  return (<div className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700"><span className="font-medium dark:text-gray-200">{label}</span><span className={`px-3 py-1 rounded-full text-xs font-bold ${isOk ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>{value}</span></div>);
};
export default function Status() {
  const [status, setStatus] = useState(null); const [loading, setLoading] = useState(true);
  useEffect(() => { const BASE = import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:5000' : ''); axios.get(`${BASE}/api/status`).then(r => setStatus(r.data)).finally(() => setLoading(false)); }, []);
  if (loading) return <div className="text-center py-20 animate-pulse">Vérification des services...</div>;
  return (<div className="max-w-2xl mx-auto"><h1 className="text-3xl font-bold mb-6 dark:text-white">📊 État des Services</h1><div className="space-y-3"><StatusIndicator label="API Backend" value={status?.api} /><StatusIndicator label="MongoDB" value={status?.db} /><StatusIndicator label="Cloudinary" value={status?.cloudinary} /></div><p className="mt-4 text-xs text-gray-500 dark:text-gray-400">Dernière vérification : {new Date(status?.timestamp).toLocaleString()}</p></div>);
}""")

write_file('frontend/src/pages/Admin.jsx', """import { useState } from 'react';
import { loginAdmin } from '../api';
import RecipeForm from '../components/RecipeForm';
import AdminDashboard from './AdminDashboard';
export default function Admin() {
  const [token, setToken] = useState(localStorage.getItem('adminToken') || null);
  const [password, setPassword] = useState(''); const [tab, setTab] = useState('dashboard');
  const login = async () => { try { const { data } = await loginAdmin(password); localStorage.setItem('adminToken', data.token); setToken(data.token); } catch { alert('❌ Mot de passe incorrect'); } };
  if (!token) return (<div className="max-w-md mx-auto mt-10 p-6 bg-white dark:bg-gray-800 rounded-xl shadow"><h2 className="text-xl font-bold mb-4 dark:text-white">Connexion Admin</h2><input type="password" placeholder="Mot de passe" className="w-full px-4 py-2 border dark:border-gray-600 rounded mb-4 dark:bg-gray-700 dark:text-white" value={password} onChange={e => setPassword(e.target.value)} /><button onClick={login} className="w-full bg-primary text-white py-2 rounded hover:opacity-90">Se connecter</button></div>);
  return (<div className="max-w-4xl mx-auto"><div className="flex gap-2 mb-6 border-b dark:border-gray-700 pb-2">{['dashboard','ajouter'].map(t => <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg font-medium transition ${tab===t ? 'bg-primary text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-200'}`}>{t==='dashboard'?'📊 Dashboard':'➕ Ajouter'}</button>)}</div>{tab==='dashboard'?<AdminDashboard/>:<RecipeForm onSubmit={async d => { const r = await loginAdmin(''); localStorage.setItem('adminToken', r.data.token); await import('../api').then(api => api.createRecipe(d)); alert('✅ Publiée'); setTab('dashboard'); }} />}</div>);
}""")

write_file('frontend/src/pages/AdminDashboard.jsx', """import { useEffect, useState } from 'react';
import { getAdminStats } from '../api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  useEffect(() => { getAdminStats().then(r => setStats(r.data)); }, []);
  if (!stats) return <p className="text-center py-20 animate-pulse">Chargement...</p>;
  const avgRating = stats.topRecipes.length ? (stats.topRecipes.reduce((a,r)=>a+r.averageRating,0)/stats.topRecipes.length).toFixed(1) : '0';
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold dark:text-white">📊 Dashboard Admin</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[{l:'Total Recettes',v:stats.total,i:'🍳'},{l:'Vues totales',v:stats.totalViews,i:'👁️'},{l:'Note moyenne',v:avgRating,i:'⭐'}].map((k,i)=>(<div key={i} className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow border dark:border-gray-700"><span className="text-3xl">{k.i}</span><p className="text-sm text-gray-500 dark:text-gray-400 mt-2">{k.l}</p><p className="text-2xl font-bold dark:text-white">{k.v}</p></div>))}
      </div>
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow border dark:border-gray-700">
        <h2 className="text-lg font-semibold mb-4 dark:text-white">📈 Top 5 (Vues)</h2>
        <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={stats.topRecipes.map(r=>({n:r.title.slice(0,15)+'...',v:r.views}))}><XAxis dataKey="n" tick={{fontSize:12}}/><YAxis/><Tooltip/><Bar dataKey="v" fill="#d97706" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow border dark:border-gray-700 overflow-hidden">
        <table className="w-full text-left"><thead className="bg-gray-50 dark:bg-gray-900 border-b dark:border-gray-700"><tr><th className="p-4 font-medium dark:text-gray-200">Recette</th><th className="p-4">Vues</th><th className="p-4">Date</th></tr></thead>
        <tbody>{stats.recent.map(r=>(<tr key={r._id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-900/50"><td className="p-4 font-medium dark:text-gray-200">{r.title}</td><td className="p-4 dark:text-gray-300">{r.views}</td><td className="p-4 text-sm text-gray-500 dark:text-gray-400">{new Date(r.createdAt).toLocaleDateString()}</td></tr>))}</tbody></table>
      </div>
    </div>
  );
}""")

write_file('frontend/src/main.jsx', """import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import * as Sentry from '@sentry/react';
import { ThemeProvider } from './context/ThemeContext';
import App from './App';
import './index.css';

if (import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({ dsn: import.meta.env.VITE_SENTRY_DSN, integrations: [Sentry.browserTracingIntegration(), Sentry.replayIntegration()], tracesSampleRate: 0.5, replaysOnErrorSampleRate: 1.0 });
}

const ErrorFallback = () => (<div className="p-8 text-center"><h2 className="text-2xl font-bold text-red-500">❌ Erreur d'interface</h2><p className="mt-2 text-gray-600 dark:text-gray-400">L'équipe a été notifiée. Rechargez.</p></div>);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <Sentry.ErrorBoundary fallback={ErrorFallback}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </Sentry.ErrorBoundary>
    </ThemeProvider>
  </React.StrictMode>
);""")

write_file('frontend/src/App.jsx', """import Navbar from './components/Navbar';
import Home from './pages/Home';
import RecipeDetail from './pages/RecipeDetail';
import Archive from './pages/Archive';
import Favorites from './pages/Favorites';
import Status from './pages/Status';
import Admin from './pages/Admin';
export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/recipe/:id" element={<RecipeDetail />} />
          <Route path="/archive" element={<Archive />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/status" element={<Status />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </main>
    </div>
  );
}""")

write_file('docker-compose.yml', """version: '3.8'
services:
  mongo:
    image: mongo:7
    container_name: blog-mongo
    restart: always
    volumes: [ mongo-data:/data/db ]
  backend:
    build: ./backend
    container_name: blog-backend
    restart: always
    ports: [ "5000:5000" ]
    env_file: backend/.env
    depends_on: [ mongo ]
  frontend:
    build: ./frontend
    container_name: blog-frontend
    restart: always
    ports: [ "80:80" ]
    depends_on: [ backend ]
volumes:
  mongo-data:""")

write_file('.github/workflows/deploy.yml', """name: 🚀 CI/CD
on: { push: { branches: [main] }, workflow_dispatch: {} }
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: vercel/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          working-directory: ./frontend
          vercel-args: '--prod'
      - run: curl -s -o /dev/null -w "%{http_code}" -X POST "${{ secrets.RENDER_DEPLOY_HOOK_URL }}"
""")

write_file('.github/workflows/backup.yml', """name: 💾 Backup MongoDB → S3
on: { schedule: [ { cron: '0 2 * * *' } ], workflow_dispatch: {} }
jobs:
  backup:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: |
          sudo apt-get update && sudo apt-get install -y mongodb-database-tools awscli
          mkdir -p /tmp/mongo-backup
          mongodump --uri "${{ secrets.MONGO_URI }}" --out /tmp/mongo-backup
          tar -czf /tmp/backup-$(date +\\%F).tar.gz -C /tmp/mongo-backup .
          aws s3 cp /tmp/backup-$(date +\\%F).tar.gz s3://${{ secrets.AWS_BUCKET_NAME }}/backups/ --region ${{ secrets.AWS_REGION || 'eu-west-1' }}
        env:
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
""")

write_file('README.md', """# 🍳 Blog Culinaire Full-Stack
Application moderne avec upload Cloudinary, Markdown, favoris, notes ⭐, export PDF, mode sombre, monitoring Sentry, et déploiement CI/CD.

## 🚀 Lancement local
\`\`\`bash
python generate_blog.py  # Génère toute la structure
cd backend && npm install && npm run dev
cd ../frontend && npm install && npm run dev
\`\`\`

## ☁️ Déploiement
1. Créez les comptes : MongoDB Atlas, Cloudinary, Vercel, Render, Sentry, AWS S3
2. Ajoutez les secrets GitHub
3. Push sur `main` → CI/CD automatique
""")

print("\n🎉 Projet généré avec succès !")
print("📁 Structure créée dans le dossier actuel.")
print("💡 Pour zip : zip -r blog-culinaire.zip backend frontend docker-compose.yml .github README.md")