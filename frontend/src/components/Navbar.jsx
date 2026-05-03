import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
export default function Navbar() {
  const { theme, toggle } = useTheme();
  return (
    <nav className="bg-white dark:bg-gray-800 shadow sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        <Link to="/" className="text-2xl font-bold text-primary">🍳 Blog Culinaire</Link>
        <div className="flex items-center gap-4">
          <Link to="/" className="hover:text-primary">Accueil</Link>
          <Link to="/archive" className="hover:text-primary">Archives</Link>
          <Link to="/favorites" className="hover:text-primary">Favoris</Link>
          <Link to="/status" className="hover:text-primary">Statut</Link>
          <Link to="/admin" className="hover:text-primary">Admin</Link>
          <button onClick={toggle} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition">{theme === 'dark' ? '☀️' : '🌙'}</button>
        </div>
      </div>
    </nav>
  );
}
