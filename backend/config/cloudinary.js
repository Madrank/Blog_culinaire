// backend/config/cloudinary.js
import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';

dotenv.config();

// Récupération sécurisée des variables (avec .trim() pour Windows)
const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

// Debug au chargement
console.log('🔍 Cloudinary variables:', {
  cloud_name: cloudName || '❌ MISSING',
  api_key: apiKey ? '***' + apiKey.slice(-4) : '❌ MISSING',
  api_secret: apiSecret ? '***' + apiSecret.slice(-4) : '❌ MISSING'
});

// Configuration UNIQUEMENT si toutes les clés sont présentes
if (cloudName && apiKey && apiSecret) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true
  });
  
  console.log('✅ Cloudinary configuré');
  
  // Test de connexion (optionnel, uniquement en dev)
  if (process.env.NODE_ENV === 'development') {
    cloudinary.api.ping()
      .then(result => {
        console.log('🏓 Cloudinary API test: OK', result);
      })
      .catch(err => {
        console.error('❌ Cloudinary API test FAILED:', err.message);
        console.error('   Vérifiez vos credentials sur https://cloudinary.com/console');
      });
  }
} else {
  console.warn('⚠️ Cloudinary NON configuré - les uploads utiliseront un placeholder');
  console.warn('   Variables manquantes:', {
    cloud_name: !cloudName,
    api_key: !apiKey,
    api_secret: !apiSecret
  });
}

export default cloudinary;