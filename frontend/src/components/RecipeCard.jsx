// frontend/src/components/RecipeCard.jsx
import { Link } from 'react-router-dom';
import { useFavorites } from '../hooks/useFavorites';

export default function RecipeCard({ recipe, isAdmin = false, onDelete }) {
  const { toggle, isFavorite } = useFavorites();
  const fav = isFavorite(recipe._id);

  const handleDelete = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (window.confirm('⚠️ Supprimer cette recette définitivement ?')) {
      onDelete?.(recipe._id);
    }
  };

  return (
    <div className="group relative bg-white dark:bg-gray-800 rounded-xl shadow hover:shadow-lg transition overflow-hidden border dark:border-gray-700">
      {/* Lien vers la recette */}
      <Link to={`/recipe/${recipe._id}`} className="block">
        <img 
          src={recipe.imageUrl} 
          alt={recipe.title} 
          className="w-full h-48 object-cover rounded-t-xl" 
          loading="lazy"
        />
        <div className="p-4">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-secondary uppercase bg-secondary/10 px-2 py-0.5 rounded">
              {recipe.category}
            </span>
            {recipe.averageRating > 0 && (
              <span className="text-xs text-yellow-500 font-medium">
                ⭐ {recipe.averageRating.toFixed(1)}
              </span>
            )}
          </div>
          <h3 className="text-lg font-bold mt-2 group-hover:text-primary transition dark:text-white line-clamp-1">
            {recipe.title}
          </h3>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-2 line-clamp-2 min-h-[40px]">
            {recipe.description}
          </p>
          <div className="flex gap-4 mt-3 text-xs text-gray-400 dark:text-gray-500">
            <span>⏱️ {recipe.prepTime + recipe.cookTime} min</span>
            <span>👥 {recipe.servings} pers.</span>
          </div>
        </div>
      </Link>

      {/* Boutons d'action */}
      <div className="absolute top-3 right-3 flex gap-2">
        {/* Favori */}
        <button 
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(recipe._id); }}
          className="p-2 bg-white/90 dark:bg-gray-700/90 backdrop-blur rounded-full shadow hover:scale-110 transition"
          aria-label={fav ? "Retirer des favoris" : "Ajouter aux favoris"}
        >
          <span className={`text-xl ${fav ? 'text-red-500' : 'text-gray-400 dark:text-gray-500'}`}>
            {fav ? '❤️' : '🤍'}
          </span>
        </button>

        {/* Supprimer (admin uniquement) */}
        {isAdmin && (
          <button 
            onClick={handleDelete}
            className="p-2 bg-red-500/90 backdrop-blur rounded-full shadow hover:bg-red-600 hover:scale-110 transition text-white"
            aria-label="Supprimer la recette"
            title="Supprimer"
          >
            🗑️
          </button>
        )}
      </div>
    </div>
  );
}