import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

const password = process.env.ADMIN_PASSWORD || 'admin123';
const hash = await bcrypt.hash(password, 10);

console.log('🔐 Hash bcrypt généré :');
console.log(`ADMIN_PASSWORD=${hash}`);
console.log('\n📋 Copiez cette ligne dans votre backend/.env de production');