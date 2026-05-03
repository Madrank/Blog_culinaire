import mongoose from 'mongoose';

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

export default mongoose.model('Recipe', recipeSchema);
