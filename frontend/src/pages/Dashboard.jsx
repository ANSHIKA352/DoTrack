import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getMe, previewSection, createSection, mergeSection, checkinTask, getStreak,
  fetchTranscript, getSections, markOnboardingComplete, getLocalDate,
} from '../api';
import Quote from '../components/Quote';
import Onboarding from '../components/Onboarding';
import './Dashboard.css';

function isOnceTaskEverDone(section, taskId) {
  if (!section.completions) return false;
  return Object.values(section.completions).some((dayTasks) => dayTasks.includes(taskId));
}

function Dashboard() {
  const [user, setUser] = useState(null);
  const [allSections, setAllSections] = useState([]);
  const [section, setSection] = useState(null);
  const [streak, setStreak] = useState(null);
  const [inputMode, setInputMode] = useState('text');
  const [method, setMethod] = useState('rules');
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [topic, setTopic] = useState('');
  const [duration, setDuration] = useState(21);
  const [mergeChoice, setMergeChoice] = useState(null);
  const [previewTasks, setPreviewTasks] = useState(null);
  const [previewDifficulty, setPreviewDifficulty] = useState('beginner');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    getMe()
      .then((u) => {
        setUser(u);
        if (!u.hasSeenOnboarding) setShowOnboarding(true);
      })
      .catch((err) => setError(err.message));
    loadSections();
  }, []);

  async function loadSections() {
    try {
      const sections = await getSections();
      setAllSections(sections);
      if (sections.length > 0) selectSection(sections[0]);
    } catch (err) {
      setError(err.message);
    }
  }

  async function selectSection(s) {
    setSection(s);
    try {
      const streakData = await getStreak(s._id);
      setStreak(streakData);
    } catch (err) {
      setError(err.message);
    }
  }

  function handleLogout() {
    localStorage.removeItem('token');
    navigate('/login');
  }

  // Step 1: generate a preview of extracted tasks (nothing saved yet)
  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (allSections.length > 0 && mergeChoice === null) {
      setMergeChoice('ask');
      return;
    }

    setLoading(true);
    try {
      let sourceText = text;
      if (inputMode === 'url') {
        const transcriptData = await fetchTranscript(url);
        sourceText = transcriptData.transcript;
      }

      const mergingIntoId = mergeChoice && mergeChoice !== 'ask' && mergeChoice !== 'new' ? mergeChoice : null;
      const preview = await previewSection(sourceText, method, mergingIntoId);

      setPreviewTasks(preview.tasks.map((t, i) => ({ ...t, _tempId: i, include: true })));
      setPreviewDifficulty(preview.difficulty || 'beginner');
    } catch (err) {
      setError(err.message);
      setMergeChoice(null);
    } finally {
      setLoading(false);
    }
  }

  // Step 2: user edits the preview
  function updatePreviewTitle(tempId, newTitle) {
    setPreviewTasks((prev) => prev.map((t) => (t._tempId === tempId ? { ...t, title: newTitle } : t)));
  }

  function togglePreviewFrequency(tempId) {
    setPreviewTasks((prev) =>
      prev.map((t) => (t._tempId === tempId ? { ...t, frequency: t.frequency === 'daily' ? 'once' : 'daily' } : t))
    );
  }

  function togglePreviewInclude(tempId) {
    setPreviewTasks((prev) => prev.map((t) => (t._tempId === tempId ? { ...t, include: !t.include } : t)));
  }

  function cancelPreview() {
    setPreviewTasks(null);
    setMergeChoice(null);
  }

  // Step 3: confirm and actually save
  async function handleConfirmSave() {
    const finalTasks = previewTasks.filter((t) => t.include).map((t) => ({ title: t.title, frequency: t.frequency }));
    if (finalTasks.length === 0) {
      setError('Keep at least one task before saving.');
      return;
    }

    setLoading(true);
    try {
      let result;
      const mergingIntoId = mergeChoice && mergeChoice !== 'ask' && mergeChoice !== 'new' ? mergeChoice : null;

      if (mergingIntoId) {
        result = await mergeSection(mergingIntoId, finalTasks, previewDifficulty);
      } else {
        result = await createSection(finalTasks, topic, duration, previewDifficulty);
      }

      setText('');
      setUrl('');
      setTopic('');
      setMergeChoice(null);
      setPreviewTasks(null);
      await loadSections();
      selectSection(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleToggle(taskId) {
    try {
      const updated = await checkinTask(section._id, taskId);
      setSection(updated);
      const streakData = await getStreak(section._id);
      setStreak(streakData);
    } catch (err) {
      setError(err.message);
    }
  }

  const today = getLocalDate();
  const todaysCompletions = section?.completions?.[today] || [];

  if (!user) return <p>Loading...</p>;

  return (
    <div className="dashboard">
      {showOnboarding && (
        <Onboarding
          onClose={() => {
            markOnboardingComplete().catch(() => {});
            setShowOnboarding(false);
          }}
        />
      )}
      <div className="dashboard-header">
        <h1>Welcome, {user.name}</h1>
        <button className="logout-btn" onClick={handleLogout}>Log out</button>
      </div>

      <div className="dashboard-layout">
        <div className="sidebar-col">
          <Quote userId={user._id} />

          {allSections.length > 0 && (
            <div className="card">
              <h2>Your sections</h2>
              <ul className="plan-list">
                {allSections.map((s) => (
                  <li key={s._id}>
                    <button
                      className={section?._id === s._id ? 'plan-item active' : 'plan-item'}
                      onClick={() => selectSection(s)}
                    >
                      {s.topic} · {s.tasks.length} tasks
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="main-col">
          <div className="card">
            <h2>Add advice</h2>

            {!previewTasks ? (
              <>
                <div className="tabs">
                  <button type="button" className={inputMode === 'text' ? 'tab active' : 'tab'} onClick={() => setInputMode('text')}>Paste text</button>
                  <button type="button" className={inputMode === 'url' ? 'tab active' : 'tab'} onClick={() => setInputMode('url')}>YouTube URL</button>
                </div>
                <form onSubmit={handleSubmit}>
                  {inputMode === 'text' ? (
                    <textarea rows={5} placeholder="Paste notes or a transcript..." value={text} onChange={(e) => setText(e.target.value)} />
                  ) : (
                    <input type="text" placeholder="https://www.youtube.com/watch?v=..." value={url} onChange={(e) => setUrl(e.target.value)} />
                  )}

                  <input
                    type="text"
                    placeholder="Topic (e.g. Overthinking, Focus)"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="topic-input"
                  />
                  <p className="helper-text">Give this advice a topic. If it matches something you're already working on, you'll be able to merge them together.</p>

                  <div className="method-toggle">
                    <label><input type="radio" name="method" checked={method === 'rules'} onChange={() => setMethod('rules')} /> Rule-based (free)</label>
                    <label><input type="radio" name="method" checked={method === 'ai'} onChange={() => setMethod('ai')} /> AI-powered</label>
                  </div>

                  <label className="duration-label">
                    Duration (days):
                    <input type="number" min="5" max="30" value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
                  </label>
                  <p className="helper-text">Choose 5–30 days. Default is 21 — enough time for a habit to start sticking.</p>

                  <button type="submit" disabled={loading}>{loading ? 'Reading advice...' : 'Preview tasks'}</button>

                  {mergeChoice === 'ask' && (
                    <div className="merge-prompt">
                      <p>You already have topics started. Merging adds these new tasks into an existing topic (no duplicates); creating a new one keeps this advice separate with its own streak and timeline.</p>
                      {allSections.map((s) => (
                        <button key={s._id} type="button" onClick={() => setMergeChoice(s._id)}>
                          Merge into: {s.topic}
                        </button>
                      ))}
                      <button type="button" onClick={() => setMergeChoice('new')}>Create new section</button>
                      <button type="button" onClick={() => setMergeChoice(null)}>Cancel</button>
                    </div>
                  )}
                </form>
              </>
            ) : (
              <div className="review-panel">
                <p className="helper-text">Review the tasks below. Edit any title, switch daily/once, or uncheck to leave one out.</p>
                <ul className="review-list">
                  {previewTasks.map((t) => (
                    <li key={t._tempId} className={t.include ? '' : 'excluded'}>
                      <input
                        type="checkbox"
                        checked={t.include}
                        onChange={() => togglePreviewInclude(t._tempId)}
                      />
                      <input
                        type="text"
                        className="review-title-input"
                        value={t.title}
                        onChange={(e) => updatePreviewTitle(t._tempId, e.target.value)}
                        disabled={!t.include}
                      />
                      <button
                        type="button"
                        className={`freq-toggle-btn freq-${t.frequency}`}
                        onClick={() => togglePreviewFrequency(t._tempId)}
                        disabled={!t.include}
                      >
                        {t.frequency}
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="review-actions">
                  <button type="button" className="secondary-btn" onClick={cancelPreview}>Cancel</button>
                  <button type="button" onClick={handleConfirmSave} disabled={loading}>
                    {loading ? 'Saving...' : 'Confirm & save'}
                  </button>
                </div>
              </div>
            )}
            {error && <p className="error-text">{error}</p>}
          </div>

          {section && (
            <div className="card">
              <h2>{section.topic} — Today's checklist</h2>
              {streak && (
                <div className="streak-row">
                  <p className="streak-line">🔥 {streak.streak} day streak · {streak.freezesRemaining} freezes left</p>
                  <button type="button" className="history-link" onClick={() => navigate(`/history/${section._id}`)}>
                    View progress →
                  </button>
                </div>
              )}
              <ul className="task-list">
                {section.tasks
                  .filter((task) => task.frequency === 'daily' || !isOnceTaskEverDone(section, task._id))
                  .map((task) => {
                    const isDone = todaysCompletions.includes(task._id);
                    return (
                      <li key={task._id}>
                        <label>
                          <input type="checkbox" checked={isDone} onChange={() => handleToggle(task._id)} />
                          <span className={isDone ? 'task-done' : ''}>{task.title}</span>
                          <span className={`freq-tag freq-${task.frequency}`}>{task.frequency}</span>
                        </label>
                      </li>
                    );
                  })}
              </ul>

              {section.tasks.some((t) => t.frequency === 'once' && isOnceTaskEverDone(section, t._id)) && (
                <div className="completed-section">
                  <h3>Completed</h3>
                  <ul className="task-list">
                    {section.tasks
                      .filter((task) => task.frequency === 'once' && isOnceTaskEverDone(section, task._id))
                      .map((task) => (
                        <li key={task._id}>
                          <label>
                            <input type="checkbox" checked={true} onChange={() => handleToggle(task._id)} />
                            <span className="task-done">{task.title}</span>
                            <span className="freq-tag freq-once">once</span>
                          </label>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;