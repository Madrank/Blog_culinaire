// backend/routes/recipes.js
import { Router } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import Recipe from '../models/Recipe.js';
import Favorite from '../models/Favorite.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import cloudinary from '../config/cloudinary.js';
import dotenv from 'dotenv';

dotenv.config();

const router = Router();

// Configuration Multer (mémoire)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB max
});

// ============================================================================
// MIDDLEWARES
// ============================================================================

// Vérification Token Admin
const authAdmin = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token requis' });
  
  try {
    req.admin = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(403).json({ error: 'Token invalide' });
  }
};

// Parser des champs de formulaire
const parseFields = (fields) => ({
  ...fields,
  title: fields.title?.trim(),
  description: fields.description?.trim(),
  markdownContent: fields.markdownContent?.trim(),
  prepTime: Number(fields.prepTime) || 0,
  cookTime: Number(fields.cookTime) || 0,
  servings: Number(fields.servings) || 1,
  ingredients: typeof fields.ingredients === 'string'
    ? fields.ingredients.split('\n').map(s => s.trim()).filter(Boolean)
    : (fields.ingredients || []),
  steps: typeof fields.steps === 'string'
    ? fields.steps.split('\n').map(s => s.trim()).filter(Boolean)
    : (fields.steps || []),
  tags: typeof fields.tags === 'string'
    ? fields.tags.split(',').map(t => t.trim()).filter(Boolean)
    : (fields.tags || [])
});

// Middleware pour incrémenter les vues (SÉCURISÉ)
const incrementViews = async (req, res, next) => {
  try {
    if (mongoose.Types.ObjectId.isValid(req.params.id)) {
      await Recipe.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
    }
  } catch (e) {
    // Ignorer les erreurs d'incrément pour ne pas bloquer la requête
  }
  next();
};

// ============================================================================
//  ROUTES SPÉCIFIQUES (DOIVENT ÊTRE AVANT /:id)
// ============================================================================

// 1. Login Admin
router.post('/admin/login', async (req, res) => {
  try {
    const { password } = req.body;
    const stored = process.env.ADMIN_PASSWORD?.trim();

    if (!password || !stored) {
      return res.status(400).json({ error: 'Mot de passe requis' });
    }

    let match = false;
    if (stored.startsWith('$2')) {
      match = await bcrypt.compare(password, stored);
    } else {
      match = password === stored; // Fallback plain text pour dev
    }

    if (!match) return res.status(401).json({ error: 'Mot de passe incorrect' });

    const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Get Tags
router.get('/tags', async (req, res) => {
  try {
    const tags = await Recipe.distinct('tags').sort();
    res.json(tags);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Admin Stats
router.get('/admin/stats', authAdmin, async (req, res) => {
  try {
    const total = await Recipe.countDocuments();
    const totalViewsAgg = await Recipe.aggregate([
      { $group: { _id: null, sum: { $sum: '$views' } } }
    ]);
    const totalViews = totalViewsAgg[0]?.sum || 0;

    const topRecipes = await Recipe.find()
      .sort({ views: -1, averageRating: -1 })
      .limit(5)
      .select('title views averageRating category');

    const recent = await Recipe.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title createdAt views');

    res.json({ total, totalViews, topRecipes, recent });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
//  ROUTES PRINCIPALES (Liste & Création)
// ============================================================================

// GET All Recipes
router.get('/', async (req, res) => {
  try {
    const { q, category, tag, page = 1, limit = 9 } = req.query;
    const filter = {};
    
    if (q) filter.title = { $regex: q, $options: 'i' };
    if (category && category !== 'undefined') filter.category = category;
    if (tag && tag !== 'undefined') filter.tags = tag;

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 9;
    const skip = (pageNum - 1) * limitNum;

    const total = await Recipe.countDocuments(filter);
    const recipes = await Recipe.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({ recipes, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Create Recipe (Upload & Fallback)
router.post('/', authAdmin, upload.single('image'), async (req, res) => {
  try {
    console.log('📦 Création:', { title: req.body.title, hasFile: !!req.file });

    let imageUrl = req.body.imageUrl?.trim() || 
      `https://via.placeholder.com/800x500/FFA500/FFFFFF?text=${encodeURIComponent(req.body.title || 'Recette')}`;

    // Upload Image si présente
    if (req.file) {
      try {
        const config = cloudinary.config();
        if (!config.cloud_name || !config.api_key) {
          throw new Error('Cloudinary configuration missing');
        }

        // Utilisation de upload_stream pour éviter les erreurs de payload trop gros
        const uploadResult = await new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: 'blog-culinaire',
              transformation: [{ width: 1200, crop: 'limit', quality: 'auto:good' }],
              resource_type: 'image'
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );
          stream.end(req.file.buffer);
        });

        imageUrl = uploadResult.secure_url;
        console.log('✅ Cloudinary upload:', imageUrl);
      } catch (uploadErr) {
        console.warn('️ Upload Cloudinary échoué (fallback placeholder):', uploadErr.message);
        // L'URL placeholder définie plus haut sera utilisée
      }
    }

    const recipeData = { ...parseFields(req.body), imageUrl };
    const recipe = await Recipe.create(recipeData);
    
    res.status(201).json(recipe);
  } catch (err) {
    console.error('❌ Erreur création:', err.message);
    res.status(500).json({ error: 'Erreur lors de la création' });
  }
});

// ============================================================================
// 🔀 ROUTES DYNAMIQUES /:id (DOIVENT ÊTRE À LA FIN)
// ============================================================================

// GET Single Recipe
router.get('/:id', incrementViews, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'ID invalide' });
    }
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ error: 'Non trouvé' });
    res.json(recipe);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT Update Recipe
router.put('/:id', authAdmin, upload.single('image'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'ID invalide' });
    }

    const updates = parseFields(req.body);

    if (req.file) {
      try {
        const config = cloudinary.config();
        if (config.cloud_name) {
          const uploadResult = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
              { folder: 'blog-culinaire', resource_type: 'image' },
              (error, result) => error ? reject(error) : resolve(result)
            );
            stream.end(req.file.buffer);
          });
          updates.imageUrl = uploadResult.secure_url;
        }
      } catch (e) {
        console.warn('⚠️ Upload update échoué');
      }
    }

    const recipe = await Recipe.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!recipe) return res.status(404).json({ error: 'Non trouvé' });
    res.json(recipe);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE Recipe
router.delete('/:id', authAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'ID invalide' });
    }
    await Recipe.findByIdAndDelete(req.params.id);
    res.json({ message: 'Recette supprimée' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST Rate Recipe
router.post('/:id/rate', async (req, res) => {
  try {
    const { userId, value } = req.body;
    if (!userId || value < 1 || value > 5) return res.status(400).json({ error: 'Note invalide' });
    
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'ID invalide' });
    }

    const recipe = await Recipe.findById(req.params.id);
    const existing = recipe.ratings.find(r => r.userId === userId);
    
    if (existing) existing.value = value;
    else {
      recipe.ratings.push({ userId, value });
      recipe.ratingCount += 1;
    }
    
    recipe.averageRating = recipe.ratings.reduce((a, b) => a + b.value, 0) / recipe.ratings.length;
    await recipe.save();
    
    res.json({ averageRating: recipe.averageRating, ratingCount: recipe.ratingCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// EXPORT
// ============================================================================
export default router;