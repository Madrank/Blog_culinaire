import { useState, useEffect } from 'react';
import { getRecipes, getTags } from '../api';
import RecipeCard from '../components/RecipeCard';
export default function Archive() {
  const [recipes, setRecipes] = useState([]); const [tags, setTags] = useState([]);
  const [page, setPage] = useState(1); const [pages, setPages] = useState(1); const [activeTag, setActiveTag] = useState('');
  useEffect(() => { getTags().then(r => setTags(r.data)); }, []);
  useEffect(() => { getRecipes({ page, tag: activeTag, limit: 9 }).then(r => { setRecipes(r.data.recipes); setPages(r.data.pages); }); }, [page, activeTag]);
  return (
    <div>
      <h1 className="text-3xl font-bold mb-6 dark:text-white">📚 Archives & Tags</h1>
      <div className="flex flex-wrap gap-2 mb-8">
        <button onClick={() => { setActiveTag(''); setPage(1); }} className={`px-3 py-1 rounded-full border transition ${!activeTag ? 'bg-primary text-white border-primary' : 'bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-200'}`}>Tous</button>
        {tags.map(t => <button key={t} onClick={() => { setActiveTag(t); setPage(1); }} className={`px-3 py-1 rounded-full border transition ${activeTag === t ? 'bg-primary text-white border-primary' : 'bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-200'}`}>{t}</button>)}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">{recipes.map(r => <RecipeCard key={r._id} recipe={r} />)}</div>
      {pages > 1 && <div className="flex justify-center gap-2 mt-8">{Array.from({ length: pages }, (_, i) => i + 1).map(p => <button key={p} onClick={() => setPage(p)} className={`w-10 h-10 rounded-lg font-medium transition ${page === p ? 'bg-primary text-white' : 'bg-white dark:bg-gray-800 border hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-200'}`}>{p}</button>)}</div>}
    </div>
  );
}
