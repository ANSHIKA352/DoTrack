import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSection, getLocalDate } from '../api';
import Heatmap from '../components/Heatmap';
import './History.css';

function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function History() {
  const { sectionId } = useParams();
  const [section, setSection] = useState(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    getSection(sectionId).then(setSection).catch((err) => setError(err.message));
  }, [sectionId]);

  if (error) return <p className="error-text">{error}</p>;
  if (!section) return <p>Loading...</p>;

  const today = getLocalDate();
  const dayCount = Math.min(
    Math.floor((new Date(today) - new Date(section.startDate)) / 86400000) + 1,
    section.durationDays
  );

  const days = [];
  for (let i = dayCount - 1; i >= 0; i--) {
    const dateStr = addDays(section.startDate, i);
    const completedIds = section.completions?.[dateStr] || [];
    const completedTasks = section.tasks.filter((t) => completedIds.includes(t._id));
    days.push({ dateStr, completedTasks });
  }

  return (
    <div className="history-page">
      <button className="back-btn" onClick={() => navigate('/dashboard')}>← Back to dashboard</button>
      <h1>{section.topic} — Progress</h1>

      <div className="card">
        <h2>Consistency</h2>
        <Heatmap plan={section} />
      </div>

      <div className="card">
        <h2>Day-by-day history</h2>
        <ul className="history-list">
          {days.map((day) => (
            <li key={day.dateStr}>
              <div className="history-date">{day.dateStr}</div>
              {day.completedTasks.length === 0 ? (
                <p className="history-empty">Nothing completed</p>
              ) : (
                <ul className="history-tasks">
                  {day.completedTasks.map((t) => (
                    <li key={t._id}>{t.title}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default History;