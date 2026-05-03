import { useState, useEffect } from 'react';
import { loginAdmin, createRecipe } from '../api';
import RecipeForm from '../components/RecipeForm';
import AdminDashboard from './AdminDashboard'; // ⚠️ L'IMPORT EST CRUCIAL ICI

export default function Admin() {
  const [token, setToken] = useState(localStorage.getItem('adminToken') || null);
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState('dashboard'); // 'dashboard' ou 'ajouter'
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Vérifier le token au chargement
  useEffect(() => {
    const stored = localStorage.getItem('adminToken');
    if (stored) setToken(stored);
  }, []);

  const login = async () => {
    try {
      setError(null);
      const { data } = await loginAdmin(password);
      localStorage.setItem('adminToken', data.token);
      setToken(data.token);
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur de connexion');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    setToken(null);
    setPassword('');
    setTab('dashboard');
  };

  const handleCreate = async (formData) => {
    setLoading(true);
    try {
      await createRecipe(formData);
      alert('✅ Recette publiée !');
      setTab('dashboard'); // Retourner au dashboard après création
    } catch (err) {
      alert('❌ Erreur: ' + (err.response?.data?.error || 'Echec'));
    } finally {
      setLoading(false);
    }
  };

  // --- ÉCRAN DE LOGIN ---
  if (!token) {
    return (
      <div className="max-w-md mx-auto mt-10 p-6 bg-white dark:bg-gray-800 rounded-xl shadow border dark:border-gray-700">
        <h2 className="text-xl font-bold mb-4 dark:text-white text-center">🔐 Administration</h2>
        {error && <p className="mb-4 text-red-500 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded text-center">{error}</p>}
        <input
          type="password"
          placeholder="Mot de passe admin"
          className="w-full px-4 py-2 border dark:border-gray-600 rounded mb-4 dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-primary"
          value={password}
          onChange={e => setPassword(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && login()}
        />
        <button onClick={login} className="w-full bg-primary text-white py-2 rounded font-bold hover:opacity-90 transition">
          Se connecter
        </button>
      </div>
    );
  }

  // --- PANNEAU ADMIN ---
  return (
    <div className="max-w-5xl mx-auto">
      {/* Header Admin */}
      <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
        <h1 className="text-2xl font-bold dark:text-white">Panneau Admin</h1>
        
        <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
          <button
            onClick={() => setTab('dashboard')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition ${
              tab === 'dashboard' ? 'bg-white dark:bg-gray-700 shadow text-primary' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            📊 Dashboard
          </button>
          <button
            onClick={() => setTab('ajouter')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition ${
              tab === 'ajouter' ? 'bg-white dark:bg-gray-700 shadow text-primary' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            ➕ Ajouter Recette
          </button>
        </div>

        <button onClick={handleLogout} className="text-sm text-red-500 hover:underline">
          Déconnexion
        </button>
      </div>

      {/* Contenu Dynamique */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow border dark:border-gray-700 p-6 min-h-[500px]">
        {tab === 'dashboard' ? (
          <AdminDashboard />
        ) : (
          <div className="max-w-2xl mx-auto">
            <h2 className="text-xl font-bold mb-4 dark:text-white">Nouvelle Recette</h2>
            <RecipeForm onSubmit={handleCreate} loading={loading} />
          </div>
        )}
      </div>
    </div>
  );
}