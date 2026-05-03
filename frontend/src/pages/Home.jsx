// frontend/src/pages/Home.jsx
import { useState, useEffect } from 'react';
import { getRecipes, deleteRecipe } from '../api';
import RecipeCard from '../components/RecipeCard';

export default function Home() {
  const [recipes, setRecipes] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  // Vérifier si l'utilisateur est admin
  useEffect(() => {
    const checkAdmin = () => {
      const token = localStorage.getItem('adminToken');
      setIsAdmin(!!token);
    };
    checkAdmin();
    // Réécouter les changements de token (storage event)
    window.addEventListener('storage', checkAdmin);
    return () => window.removeEventListener('storage', checkAdmin);
  }, []);

  // Charger les recettes
  useEffect(() => {
    const fetchRecipes = async () => {
      setLoading(true);
      try {
        const res = await getRecipes({ 
          q: search || undefined, 
          category: category || undefined 
        });
        setRecipes(res.data.recipes);
      } catch (err) {
        console.error('Erreur chargement recettes:', err);
      } finally {
        setLoading(false);
      }
    };
    const timer = setTimeout(fetchRecipes, 300); // Debounce
    return () => clearTimeout(timer);
  }, [search, category]);

  // Fonction de suppression
  const handleDelete = async (id) => {
    try {
      await deleteRecipe(id);
      // Retirer la recette de l'affichage immédiatement
      setRecipes(prev => prev.filter(r => r._id !== id));
    } catch (err) {
      console.error('Erreur suppression:', err);
      const msg = err.response?.data?.error || 'Impossible de supprimer la recette';
      alert('❌ ' + msg);
    }
  };

  return (
    <>
      <h1 className="text-3xl font-bold text-center mb-6 dark:text-white">🍽️ Découvrez nos recettes</h1>
      
      {/* Filtres */}
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <input
          placeholder="Rechercher une recette..."
          className="flex-1 px-4 py-2 border dark:border-gray-600 rounded-lg dark:bg-gray-800 dark:text-white focus:outline-primary focus:ring-2 focus:ring-primary/20 transition"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select 
          className="px-4 py-2 border dark:border-gray-600 rounded-lg dark:bg-gray-800 dark:text-white focus:outline-primary focus:ring-2 focus:ring-primary/20 transition"
          value={category} 
          onChange={e => setCategory(e.target.value)}
        >
          <option value="">Toutes catégories</option>
          <option>Entrée</option>
          <option>Plat</option>
          <option>Dessert</option>
          <option>Boisson</option>
          <option>Autre</option>
        </select>
      </div>

      {/* Liste des recettes */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-xl shadow animate-pulse">
              <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded-t-xl" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4" />
                <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full" />
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : recipes.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-xl shadow">
          <p className="text-4xl mb-4">🍳</p>
          <p className="text-gray-500 dark:text-gray-400 text-lg">
            {search || category ? 'Aucune recette ne correspond à votre recherche' : 'Aucune recette pour le moment'}
          </p>
          {isAdmin && (
            <p className="text-sm text-gray-400 mt-2">
              Connecté en admin → <a href="/admin" className="text-primary hover:underline">Ajoutez votre première recette !</a>
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {recipes.map(recipe => (
            <RecipeCard 
              key={recipe._id} 
              recipe={recipe} 
              isAdmin={isAdmin}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </>
  );
}