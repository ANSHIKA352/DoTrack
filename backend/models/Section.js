import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  frequency: { type: String, enum: ['daily', 'once'], default: 'daily' },
  difficulty: { type: String, enum: ['beginner', 'moderate', 'advanced'], default: 'beginner' },
  addedDate: { type: String, required: true }, // 'YYYY-MM-DD' - fixes the fairness bug
});

const sectionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  topic: { type: String, required: true }, // e.g. "Overthinking", short label
  startDate: { type: String, required: true },
  durationDays: { type: Number, required: true },
  tasks: [taskSchema],
  completions: {
    type: Map,
    of: [String],
    default: {},
  },
  freezesRemaining: { type: Number, default: 3 },
  streakFreezesUsed: {
    type: Map,
    of: Boolean,
    default: {},
  },
  lastSettledDate: { type: String, default: null },
});

const Section = mongoose.model('Section', sectionSchema);

export default Section;