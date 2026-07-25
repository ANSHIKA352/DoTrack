import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import extractTasks from './utils/extractTasks.js';
import requireAuth from './middleware/auth.js';
import { YoutubeTranscript } from 'youtube-transcript';
import extractVideoId from './utils/extractVideoId.js';
import extractTasksWithAI from './utils/extractTasksWithAI.js';
import cors from 'cors';
import Section from './models/Section.js';

dotenv.config();

const app = express();
app.use(cors({ origin: ['http://localhost:5173', 'https://do-track-one.vercel.app'] }));
console.log('Mongo URI being used:', process.env.MONGODB_URI?.replace(/:[^:@]+@/, ':****@'));
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch((err) => console.error('MongoDB connection error:', err));

app.get('/', (req, res) => {
  res.send('Hello, DoTrack!');
});

app.use(express.json());

app.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword });
    res.status(201).json({ id: user._id, name: user.name, email: user.email });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    res.status(400).json({ error: err.message });
  }
});

app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: 'Invalid email or password' });

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/extract', requireAuth, (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'No text provided' });
  const tasks = extractTasks(text);
  res.json({ tasks });
});

app.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId).select('-password');
  res.json(user);
});

app.post('/me/onboarding-complete', requireAuth, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.userId, { hasSeenOnboarding: true }, { new: true }).select('-password');
    res.json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function isDayComplete(section, dateStr) {
  const relevantTaskIds = section.tasks
    .filter(t => t.frequency === 'daily' && t.addedDate <= dateStr)
    .map(t => t._id.toString());
  const completed = section.completions.get(dateStr) || [];
  return relevantTaskIds.length > 0 && relevantTaskIds.every(id => completed.includes(id));
}

function getDifficultyLevel(startDate) {
  const daysSince = Math.floor((new Date() - new Date(startDate + 'T00:00:00Z')) / 86400000);
  if (daysSince < 7) return 'beginner';
  if (daysSince < 14) return 'moderate';
  return 'advanced';
}

async function settleSection(section, today) {
  let cursor = section.lastSettledDate ? addDays(section.lastSettledDate, 1) : section.startDate;
  let changed = false;

  while (cursor < today) {
    if (!isDayComplete(section, cursor)) {
      if (section.freezesRemaining > 0) {
        section.freezesRemaining--;
        section.streakFreezesUsed.set(cursor, true);
        changed = true;
      }
    }
    cursor = addDays(cursor, 1);
  }

  section.lastSettledDate = addDays(today, -1);
  if (changed) await section.save();
  return section;
}

function calculateStreak(section, today) {
  let streak = 0;
  let cursor = isDayComplete(section, today) ? today : addDays(today, -1);

  while (cursor >= section.startDate) {
    if (isDayComplete(section, cursor) || section.streakFreezesUsed.get(cursor)) {
      streak++;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  return { streak, freezesLeft: section.freezesRemaining };
}

async function checkAiLimit(req, res) {
  const user = await User.findById(req.userId);
  const today = new Date().toISOString().slice(0, 10);
  const DAILY_AI_LIMIT = 5;
  if (user.aiGenerationsDate !== today) {
    user.aiGenerationsDate = today;
    user.aiGenerationsCount = 0;
  }
  if (user.aiGenerationsCount >= DAILY_AI_LIMIT) {
    res.status(429).json({ error: `Daily AI generation limit (${DAILY_AI_LIMIT}) reached. Try again tomorrow.` });
    return false;
  }
  user.aiGenerationsCount++;
  await user.save();
  return true;
}

app.post('/sections/preview', requireAuth, async (req, res) => {
  try {
    const { text, method, sectionId } = req.body;
    if (!text) return res.status(400).json({ error: 'No text provided' });

    if (method === 'ai') {
      const ok = await checkAiLimit(req, res);
      if (!ok) return;
    }

    let level = 'beginner';
    if (sectionId) {
      const existing = await Section.findOne({ _id: sectionId, user: req.userId });
      if (existing) level = getDifficultyLevel(existing.startDate);
    }

    const extractedTasks = method === 'ai' ? await extractTasksWithAI(text, level) : extractTasks(text);
    if (extractedTasks.length === 0) {
      return res.status(400).json({ error: 'No actionable tasks found in that text' });
    }

    res.json({ tasks: extractedTasks, difficulty: level });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
});

app.get('/sections/:sectionId', requireAuth, async (req, res) => {
  try {
    const section = await Section.findOne({ _id: req.params.sectionId, user: req.userId });
    if (!section) return res.status(404).json({ error: 'Section not found' });
    res.json(section);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/sections', requireAuth, async (req, res) => {
  try {
    const { tasks, topic, durationDays, difficulty } = req.body;
    if (!tasks || tasks.length === 0) return res.status(400).json({ error: 'No tasks provided' });

    const today = new Date().toISOString().slice(0, 10);
    const finalTasks = tasks.map(t => ({
      title: t.title,
      frequency: t.frequency || 'daily',
      addedDate: today,
      difficulty: difficulty || 'beginner',
    }));

    const section = await Section.create({
      user: req.userId,
      topic: topic || 'General',
      startDate: today,
      durationDays: Math.min(Math.max(durationDays || 21, 5), 30),
      tasks: finalTasks,
    });

    res.status(201).json(section);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
});

app.get('/sections', requireAuth, async (req, res) => {
  try {
    const sections = await Section.find({ user: req.userId }).sort({ startDate: -1 });
    res.json(sections);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/sections/:sectionId/merge', requireAuth, async (req, res) => {
  try {
    const { tasks, difficulty } = req.body;
    const section = await Section.findOne({ _id: req.params.sectionId, user: req.userId });
    if (!section) return res.status(404).json({ error: 'Section not found' });
    if (!tasks || tasks.length === 0) return res.status(400).json({ error: 'No tasks provided' });

    const today = new Date().toISOString().slice(0, 10);
    const existingTitles = section.tasks.map(t => t.title.toLowerCase());
    const newTasks = tasks
      .filter(t => !existingTitles.includes(t.title.toLowerCase()))
      .map(t => ({ title: t.title, frequency: t.frequency || 'daily', addedDate: today, difficulty: difficulty || 'beginner' }));

    section.tasks.push(...newTasks);
    await section.save();
    res.json(section);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
});

app.post('/sections/:sectionId/checkin', requireAuth, async (req, res) => {
  try {
    const { taskId, today: clientToday } = req.body;
    const section = await Section.findOne({ _id: req.params.sectionId, user: req.userId });
    if (!section) return res.status(404).json({ error: 'Section not found' });

    const today = clientToday || new Date().toISOString().slice(0, 10);
    const todaysCompletions = section.completions.get(today) || [];

    const idx = todaysCompletions.indexOf(taskId);
    if (idx === -1) todaysCompletions.push(taskId);
    else todaysCompletions.splice(idx, 1);
    section.completions.set(today, todaysCompletions);

    await section.save();
    res.json(section);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/sections/:sectionId/streak', requireAuth, async (req, res) => {
  try {
    let section = await Section.findOne({ _id: req.params.sectionId, user: req.userId });
    if (!section) return res.status(404).json({ error: 'Section not found' });

    const clientToday = req.query.today || new Date().toISOString().slice(0, 10);
    section = await settleSection(section, clientToday);
    const { streak, freezesLeft } = calculateStreak(section, clientToday);
    res.json({ streak, freezesRemaining: freezesLeft });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/sections/:sectionId/tasks/:taskId', requireAuth, async (req, res) => {
  try {
    const section = await Section.findOne({ _id: req.params.sectionId, user: req.userId });
    if (!section) return res.status(404).json({ error: 'Section not found' });

    section.tasks = section.tasks.filter(t => t._id.toString() !== req.params.taskId);
    await section.save();
    res.json(section);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/transcript', requireAuth, async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'No URL provided' });

    const videoId = extractVideoId(url);
    if (!videoId) return res.status(400).json({ error: 'Could not find a video ID in that URL' });

    const items = await YoutubeTranscript.fetchTranscript(videoId);
    const text = items.map(i => i.text).join(' ');

    res.json({ transcript: text });
  } catch (err) {
  console.error(err);
  if (err.name === 'YoutubeTranscriptDisabledError' || err.message?.includes('disabled')) {
    return res.status(422).json({ error: 'This video does not have captions enabled. Try a different video, or paste the transcript text manually.' });
  }
  res.status(502).json({ error: 'Could not fetch a transcript for that video. It may not have captions or the server may be temporarily rate-limited.' });
}
});

app.listen(3000, () => {
  console.log('Server running at http://localhost:3000');
});

