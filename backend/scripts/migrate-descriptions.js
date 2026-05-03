import mongoose from 'mongoose'; import dotenv from 'dotenv'; import Recipe from '../models/Recipe.js';
dotenv.config();
const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const recipes = await Recipe.find({ $or: [{ markdownContent: { $exists: false } }, { markdownContent: null }] });
    let updated = 0;
    for (const r of recipes) { r.markdownContent = r.description || ''; await r.save(); updated++; }
    console.log(`✅ ${updated} recette(s) migrées.`); process.exit(0);
  } catch (e) { console.error('❌', e); process.exit(1); }
}; run();
