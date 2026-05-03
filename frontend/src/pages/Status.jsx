import { useState, useEffect } from 'react';
import axios from 'axios';
const StatusIndicator = ({ label, value }) => {
  const isOk = value === 'connected' || value === 'configured' || value === 'ok';
  return (<div className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700"><span className="font-medium dark:text-gray-200">{label}</span><span className={`px-3 py-1 rounded-full text-xs font-bold ${isOk ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>{value}</span></div>);
};
export default function Status() {
  const [status, setStatus] = useState(null); const [loading, setLoading] = useState(true);
  useEffect(() => { const BASE = import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:5000' : ''); axios.get(`${BASE}/api/status`).then(r => setStatus(r.data)).finally(() => setLoading(false)); }, []);
  if (loading) return <div className="text-center py-20 animate-pulse">Vérification des services...</div>;
  return (<div className="max-w-2xl mx-auto"><h1 className="text-3xl font-bold mb-6 dark:text-white">📊 État des Services</h1><div className="space-y-3"><StatusIndicator label="API Backend" value={status?.api} /><StatusIndicator label="MongoDB" value={status?.db} /><StatusIndicator label="Cloudinary" value={status?.cloudinary} /></div><p className="mt-4 text-xs text-gray-500 dark:text-gray-400">Dernière vérification : {new Date(status?.timestamp).toLocaleString()}</p></div>);
}
