import './Heatmap.css';

function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function Heatmap({ plan }) {
  const dailyTaskIds = plan.tasks
    .filter((t) => t.frequency === 'daily')
    .map((t) => t._id);

  const today = new Date().toISOString().slice(0, 10);

  const days = [];
  for (let i = 0; i < plan.durationDays; i++) {
    const dateStr = addDays(plan.startDate, i);
    const completed = plan.completions?.[dateStr] || [];
    const doneCount = dailyTaskIds.filter((id) => completed.includes(id)).length;

    let level = 'level-0';
    if (dateStr > today) level = 'level-future';
    else if (doneCount === 0) level = 'level-0';
    else if (doneCount < dailyTaskIds.length) level = 'level-1';
    else level = 'level-2';

    days.push({ dateStr, level });
  }

  return (
    <div className="heatmap">
      {days.map((day) => (
        <div key={day.dateStr} className={`heatmap-cell ${day.level}`} title={day.dateStr} />
      ))}
    </div>
  );
}

export default Heatmap;