import { useState, useEffect } from 'react';
import './Quote.css';

const fallbackQuotes = [
  'Discipline is choosing between what you want now and what you want most.',
  'Small daily improvements are the key to staggering long-term results.',
  'Motivation gets you going, but discipline keeps you growing.',
  'You do not rise to the level of your goals. You fall to the level of your systems.',
  'The successful warrior is the average person with laser-like focus.',
  'Action is the foundational key to all success.',
  'What you do every day matters more than what you do once in a while.',
  'We are what we repeatedly do. Excellence, then, is not an act, but a habit.',
  'The pain of discipline weighs ounces; the pain of regret weighs tons.',
  'Progress is impossible without change, and those who cannot change their minds cannot change anything.',
];

function hashString(str, mod) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) % mod;
  }
  return hash;
}

function getFallbackQuote(seed) {
  return fallbackQuotes[hashString(seed, fallbackQuotes.length)];
}

function Quote({ userId }) {
  const today = new Date().toISOString().slice(0, 10);
  const seed = `${today}-${userId || 'anon'}`;
  const [quote, setQuote] = useState(getFallbackQuote(seed));

  useEffect(() => {
    const cacheKey = `dailyQuote-${userId}`;
    const cached = sessionStorage.getItem(cacheKey);
    const cachedDate = sessionStorage.getItem(`${cacheKey}-date`);

    if (cached && cachedDate === today) {
      setQuote(cached);
      return;
    }

    fetch('https://api.quotable.io/random?tags=motivational|inspirational')
      .then((res) => {
        if (!res.ok) throw new Error('API failed');
        return res.json();
      })
      .then((data) => {
        setQuote(data.content);
        sessionStorage.setItem(cacheKey, data.content);
        sessionStorage.setItem(`${cacheKey}-date`, today);
      })
      .catch(() => {
        // API failed - fallback quote (seeded by user + date) already showing
      });
  }, [userId]);

  return (
    <div className="quote-card">
      <p className="quote-text">"{quote}"</p>
    </div>
  );
}

export default Quote;