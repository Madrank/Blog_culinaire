// frontend/src/pages/RecipeDetail.jsx
import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { getRecipe, deleteRecipe } from '../api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Comments from '../components/Comments';
import RatingStars from '../components/RatingStars';
import PDFExportButton from '../components/PDFExportButton';

export default function RecipeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const contentRef = useRef(null);

  // Vérifier admin + charger recette
  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    setIsAdmin(!!token);

    getRecipe(id)
      .then(res => setRecipe(res.data))
      .catch(err => console.error('Erreur chargement recette:', err))
      .finally(() => setLoading(false));
  }, [id]);

  // Fonction de suppression
  const handleDelete = async () => {
    if (!window.confirm('⚠️ Supprimer définitivement cette recette ?\n\nCette action est irréversible.')) {
      return;
    }
    
    try {
      await deleteRecipe(id);
      alert('✅ Recette supprimée avec succès');
      navigate('/'); // Retour à l'accueil
    } catch (err) {
      console.error('Erreur suppression:', err);
      const msg = err.response?.data?.error || 'Impossible de supprimer la recette';
      alert('❌ ' + msg);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-20 text-center">
        <div className="animate-pulse">
          <div className="h-80 bg-gray-200 dark:bg-gray-700 rounded-xl mb-6" />
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mx-auto mb-4" />
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mx-auto" />
        </div>
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="max-w-4xl mx-auto py-20 text-center">
        <p className="text-4xl mb-4">🔍</p>
        <p className="text-gray-500 dark:text-gray-400 text-lg">Recette introuvable</p>
        <button 
          onClick={() => navigate('/')}
          className="mt-4 px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition"
        >
          Retour à l'accueil
        </button>
      </div>
    );
  }

  return (
    <article className="max-w-4xl mx-auto" ref={contentRef}>
      {/* Image principale */}
      <img 
        src={recipe.imageUrl} 
        alt={recipe.title} 
        className="w-full h-80 object-cover rounded-xl mb-6 shadow-lg"
        loading="lazy"
      />

      {/* En-tête avec actions */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <span className="inline-block text-xs font-semibold text-secondary uppercase bg-secondary/10 px-3 py-1 rounded-full mb-2">
            {recipe.category}
          </span>
          <h1 className="text-3xl font-bold dark:text-white">{recipe.title}</h1>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <PDFExportButton title={recipe.title} targetRef={contentRef} />
          
          {isAdmin && (
            <button 
              onClick={handleDelete}
              className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition shadow"
            >
              🗑️ Supprimer
            </button>
          )}
        </div>
      </header>

      {/* Métadonnées */}
      <div className="flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400 mb-6 pb-6 border-b dark:border-gray-700">
        <span className="flex items-center gap-1">🥄 {recipe.prepTime} min prép.</span>
        <span className="flex items-center gap-1">🔥 {recipe.cookTime} min cuisson</span>
        <span className="flex items-center gap-1">👥 {recipe.servings} portions</span>
        {recipe.tags?.length > 0 && (
          <span className="flex items-center gap-1">
            🏷️ {recipe.tags.slice(0, 3).join(', ')}{recipe.tags.length > 3 && '...'}
          </span>
        )}
      </div>

      {/* Notation */}
      <RatingStars 
        recipeId={recipe._id} 
        initialAvg={recipe.averageRating || 0} 
        initialCount={recipe.ratingCount || 0} 
      />

      {/* Contenu Markdown */}
      <section className="mt-8 prose prose-lg max-w-none prose-headings:text-gray-800 dark:prose-headings:text-white prose-a:text-primary dark:prose-p:text-gray-300 dark:prose-strong:text-white">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {recipe.markdownContent || recipe.description || '*Aucune description disponible*'}
        </ReactMarkdown>
      </section>

      {/* Ingrédients */}
      {recipe.ingredients?.length > 0 && (
        <section className="mt-10 bg-gray-50 dark:bg-gray-800/50 p-6 rounded-xl border dark:border-gray-700">
          <h2 className="text-xl font-semibold mb-4 dark:text-white flex items-center gap-2">
            📦 Ingrédients
            <span className="text-sm font-normal text-gray-500">({recipe.ingredients.length})</span>
          </h2>
          <ul className="grid sm:grid-cols-2 gap-2 list-disc pl-5 dark:text-gray-300">
            {recipe.ingredients.map((ing, i) => (
              <li key={i} className="leading-relaxed">{ing}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Étapes (si dans markdownContent ou steps) */}
      {recipe.steps?.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold mb-4 dark:text-white">👨‍🍳 Étapes</h2>
          <ol className="list-decimal pl-5 space-y-3 dark:text-gray-300">
            {recipe.steps.map((step, i) => (
              <li key={i} className="leading-relaxed">{step}</li>
            ))}
          </ol>
        </section>
      )}

      {/* Commentaires */}
      <Comments />
    </article>
  );
}