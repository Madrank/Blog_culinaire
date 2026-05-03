// backend/test-cloudinary.js
import cloudinary from './config/cloudinary.js';
import fs from 'fs';

console.log('🧪 Test Cloudinary...');

// Créer une petite image test (1x1 pixel rouge en base64)
const testImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';

try {
  console.log('📤 Upload test image...');
  const result = await cloudinary.uploader.upload(testImage, {
    folder: 'blog-culinaire-test',
    public_id: `test-${Date.now()}`
  });
  
  console.log('✅ Upload réussi!');
  console.log('   URL:', result.secure_url);
  console.log('   ID:', result.public_id);
  
  // Nettoyer (supprimer l'image de test)
  await cloudinary.uploader.destroy(result.public_id);
  console.log('🗑️ Image de test supprimée');
  
  process.exit(0);
} catch (err) {
  console.error('❌ Échec test Cloudinary:', err.message);
  console.error('   Error object:', JSON.stringify(err, null, 2));
  process.exit(1);
}