import { useFavorites } from '../hooks/useFavorites';
import { getRecipe } from '../api';
import { useEffect, useState } from 'react';
import RecipeCard from '../components/RecipeCard';
export default function Favorites() {
  const { favorites } = useFavorites(); const [recipes, setRecipes] = useState([]); const [loading, setLoading] = useState(true);
  useEffect(() => { if (favorites.length === 0) { setLoading(false); return; } Promise.all(favorites.map(id => getRecipe(id).catch(() => null))).then(res => setRecipes(res.filter(Boolean).map(r => r.data))).finally(() => setLoading(false)); }, [favorites]);
  if (loading) return <p className="text-center py-10">Chargement...</p>;
  if (recipes.length === 0) return <p className="text-center py-10 text-gray-500 dark:text-gray-400">Aucun favori enregistré 🤍</p>;
  return ( <div><h1 className="text-3xl font-bold mb-6 dark:text-white">❤️ Mes Favoris</h1><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">{recipes.map(r => <RecipeCard key={r._id} recipe={r} />)}</div></div> );
}
