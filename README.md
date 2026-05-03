# 🍳 Blog Culinaire Full-Stack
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
