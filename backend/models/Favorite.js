import mongoose from 'mongoose';
const favoriteSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  recipeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', required: true }
}, { timestamps: true });
favoriteSchema.index({ userId: 1, recipeId: 1 }, { unique: true });
export default mongoose.model('Favorite', favoriteSchema);
