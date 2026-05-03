import { Router } from 'express';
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
export default router;
