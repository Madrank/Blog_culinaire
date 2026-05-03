import { useEffect, useState } from 'react';
import { getAdminStats } from '../api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// Couleurs pour le mode sombre/clair
const COLORS = ['#d97706', '#f59e0b', '#fbbf24', '#fcd34d'];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await getAdminStats();
        setStats(res.data);
      } catch (err) {
        console.error('Erreur stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-gray-500 animate-pulse">Chargement des statistiques...</p>
      </div>
    );
  }

  if (!stats) {
    return <p className="text-center text-red-500 py-10">Impossible de charger les données.</p>;
  }

  // Calcul de la note moyenne globale
  const avgRating = stats.topRecipes.length > 0
    ? (stats.topRecipes.reduce((acc, r) => acc + (r.averageRating || 0), 0) / stats.topRecipes.length).toFixed(1)
    : '0.0';

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold dark:text-white border-b dark:border-gray-700 pb-4">📊 Tableau de bord</h2>

      {/* KPIs (Cartes du haut) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Recettes', value: stats.total, icon: '🍳', color: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400' },
          { label: 'Vues Totales', value: stats.totalViews, icon: '️', color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' },
          { label: 'Note Moyenne', value: avgRating, icon: '⭐', color: 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400' },
          { label: 'Catégories', value: '5', icon: '📂', color: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400' }
        ].map((kpi, idx) => (
          <div key={idx} className="bg-white dark:bg-gray-800 p-5 rounded-xl shadow-sm border dark:border-gray-700 flex items-center gap-4">
            <div className={`p-3 rounded-full text-2xl ${kpi.color}`}>{kpi.icon}</div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">{kpi.label}</p>
              <p className="text-2xl font-bold dark:text-white">{kpi.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Graphique Top Recettes */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border dark:border-gray-700">
        <h3 className="text-lg font-semibold mb-4 dark:text-white">📈 Top 5 Recettes (par vues)</h3>
        <div className="h-72 w-full">
          {stats.topRecipes.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.topRecipes.map(r => ({ name: r.title, vues: r.views }))}>
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#9ca3af' }} interval={0} angle={-15} textAnchor="end" height={60} />
                <YAxis tick={{ fill: '#9ca3af' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '8px', color: '#fff' }}
                  cursor={{ fill: 'rgba(255,255,255,0.1)' }}
                />
                <Bar dataKey="vues" fill="#d97706" radius={[4, 4, 0, 0]}>
                  {stats.topRecipes.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">Pas assez de données pour le graphique</div>
          )}
        </div>
      </div>

      {/* Tableau des recettes récentes */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border dark:border-gray-700 overflow-hidden">
        <div className="p-4 border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
          <h3 className="font-semibold dark:text-white">🕒 Recettes Récentes</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400">
              <tr>
                <th className="p-4 font-medium">Titre</th>
                <th className="p-4 font-medium">Catégorie</th>
                <th className="p-4 font-medium">Vues</th>
                <th className="p-4 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-gray-700">
              {stats.recent.map(r => (
                <tr key={r._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition">
                  <td className="p-4 font-medium dark:text-gray-200">{r.title}</td>
                  <td className="p-4 text-gray-500 dark:text-gray-400"><span className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-xs">{r.category}</span></td>
                  <td className="p-4 dark:text-gray-300">{r.views}</td>
                  <td className="p-4 text-gray-400">{new Date(r.createdAt).toLocaleDateString('fr-FR')}</td>
                </tr>
              ))}
              {stats.recent.length === 0 && (
                <tr><td colSpan="4" className="p-8 text-center text-gray-500">Aucune recette publiée</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}