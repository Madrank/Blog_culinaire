// backend/server.js
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import * as Sentry from '@sentry/node';
import recipeRoutes from './routes/recipes.js';
import favoriteRoutes from './routes/favorites.js';
import bcrypt from 'bcryptjs';

// 1. Charger .env EN PREMIER (chemin explicite pour Windows)
dotenv.config({ path: './.env' });

// 2. Initialiser Sentry (optionnel, en production uniquement)
if (process.env.NODE_ENV === 'production' && process.env.SENTRY_DSN_BACKEND) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN_BACKEND,
    tracesSampleRate: 0.5,
    environment: process.env.NODE_ENV
  });
}

const app = express();

// 3. Middlewares Sentry (avant les routes)
app.use(Sentry.Handlers.requestHandler());
app.use(Sentry.Handlers.tracingHandler());

// 4. CORS + JSON
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 5. Hash du mot de passe admin au premier lancement (si plain text)
const initAdmin = async () => {
  const pwd = process.env.ADMIN_PASSWORD;
  if (pwd && !pwd.startsWith('$2')) {
    const hash = await bcrypt.hash(pwd, 10);
    process.env.ADMIN_PASSWORD = hash;
    console.log('🔐 Mot de passe admin hashé en mémoire (dev)');
  }
};

// 6. Connexion MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connecté');
    initAdmin();
  })
  .catch(err => console.error('❌ MongoDB:', err.message));

// 7. Routes
app.use('/api/recipes', recipeRoutes);
app.use('/api/favorites', favoriteRoutes);

// 8. Health check + Status
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.get('/api/status', async (req, res) => {
  const status = {
    api: 'ok',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    cloudinary: process.env.CLOUDINARY_CLOUD_NAME ? 'configured' : 'missing',
    timestamp: new Date().toISOString()
  };
  res.status(status.db === 'connected' ? 200 : 503).json(status);
});

// 9. ErrorHandler Sentry (après toutes les routes)
app.use(Sentry.Handlers.errorHandler());

// 10. Démarrage serveur
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Backend: http://localhost:${PORT}`);
});