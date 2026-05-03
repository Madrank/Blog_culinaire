// test-mongo.js - Test minimal MongoDB
import dns from 'dns';
dns.setDefaultResultOrder('ipv4first');

import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

console.log('🔍 URI utilisée:', process.env.MONGO_URI?.replace(/:[^@]+@/, ':****@'));

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connecté avec succès !');
    process.exit(0);
  })
  .catch(err => {
    console.error('❌ Erreur:', err.message);
    console.error('💡 Code:', err.code);
    process.exit(1);
  });