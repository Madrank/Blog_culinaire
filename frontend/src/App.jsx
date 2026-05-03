// frontend/src/App.jsx
import { Routes, Route } from 'react-router-dom'; // ← BrowserRouter REMOVED
import Navbar from './components/Navbar';
import Home from './pages/Home';
import RecipeDetail from './pages/RecipeDetail';
import Archive from './pages/Archive';
import Favorites from './pages/Favorites';
import Status from './pages/Status';
import Admin from './pages/Admin';

export default function App() {
  return (
    
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 transition-colors">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/recipe/:id" element={<RecipeDetail />} />
          <Route path="/archive" element={<Archive />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/status" element={<Status />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </main>
    </div>
  );
}