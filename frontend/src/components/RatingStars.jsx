import { useState } from 'react';
import { rateRecipe } from '../api';
export default function RatingStars({ recipeId, initialAvg = 0, initialCount = 0 }) {
  const userId = localStorage.getItem('userId') || crypto.randomUUID();
  const [avg, setAvg] = useState(initialAvg); const [count, setCount] = useState(initialCount);
  const [hover, setHover] = useState(0); const [userVal, setUserVal] = useState(0);
  const submit = async (val) => {
    setUserVal(val);
    try { const { data } = await rateRecipe(recipeId, { userId, value: val }); setAvg(data.averageRating); setCount(data.ratingCount); } catch (e) { console.error(e); }
  };
  return (
    <div className="flex items-center gap-2 mt-2">
      <div className="flex">{[1,2,3,4,5].map(s => <button key={s} onClick={() => submit(s)} onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(userVal)} className="text-2xl focus:outline-none transition hover:scale-110">{(hover || userVal) >= s ? '⭐' : '☆'}</button>)}</div>
      <span className="text-sm text-gray-500 dark:text-gray-400">{avg.toFixed(1)} ({count} avis)</span>
    </div>
  );
}
