import { useState } from 'react';
import MDEditor from '@uiw/react-md-editor';
export default function RecipeForm({ onSubmit }) {
  const [form, setForm] = useState({ title: '', markdownContent: '', ingredients: '', steps: '', prepTime: 0, cookTime: 0, servings: 1, category: 'Plat', tags: '', imageUrl: '' });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const handleFile = e => { const f = e.target.files[0]; if (f) { setFile(f); setPreview(URL.createObjectURL(f)); } };
  const submit = e => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k,v]) => fd.append(k, v));
    if (file) fd.append('image', file);
    onSubmit(fd);
  };
  return (
    <form onSubmit={submit} className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow space-y-5">
      <input className="w-full px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" placeholder="Titre" required value={form.title} onChange={e => setForm({...form, title: e.target.value})} />
      <div className="border rounded-lg overflow-hidden dark:border-gray-600">
        <p className="bg-gray-100 dark:bg-gray-700 px-4 py-2 text-sm font-medium dark:text-gray-200">📝 Contenu (Markdown)</p>
        <div data-color-mode="light" className="dark:data-color-mode-dark">
          <MDEditor value={form.markdownContent} onChange={v => setForm({...form, markdownContent: v || ''})} preview="edit" height={250} />
        </div>
      </div>
      <textarea className="w-full px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" placeholder="Ingrédients (1 par ligne)" value={form.ingredients} onChange={e => setForm({...form, ingredients: e.target.value})} />
      <textarea className="w-full px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" placeholder="Étapes (1 par ligne)" value={form.steps} onChange={e => setForm({...form, steps: e.target.value})} />
      <div className="grid grid-cols-3 gap-4">
        <input type="number" placeholder="Prép. (min)" className="px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" value={form.prepTime} onChange={e => setForm({...form, prepTime: +e.target.value})} />
        <input type="number" placeholder="Cuisson (min)" className="px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" value={form.cookTime} onChange={e => setForm({...form, cookTime: +e.target.value})} />
        <input type="number" placeholder="Portions" className="px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" value={form.servings} onChange={e => setForm({...form, servings: +e.target.value})} />
      </div>
      <select className="w-full px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
        <option>Entrée</option><option>Plat</option><option>Dessert</option><option>Boisson</option><option>Autre</option>
      </select>
      <input className="w-full px-4 py-2 border dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white" placeholder="Tags (ex: végan, rapide, sans gluten)" value={form.tags} onChange={e => setForm({...form, tags: e.target.value})} />
      <div className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center">
        <label className="cursor-pointer block">
          <span className="text-sm text-gray-600 dark:text-gray-400">📷 Glissez une image ou cliquez</span>
          <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
        </label>
        {preview && <img src={preview} alt="Aperçu" className="mt-3 mx-auto h-40 object-cover rounded shadow" />}
      </div>
      <button type="submit" className="w-full bg-primary text-white py-2 rounded hover:opacity-90 transition">Publier</button>
    </form>
  );
}
