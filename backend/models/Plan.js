import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  frequency: { type: String, enum: ['daily', 'once'], default: 'daily' },
  assignedDay: { type: Number, default: null }, // only used for 'once' tasks
  
});

const planSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startDate: { type: String, required: true }, // 'YYYY-MM-DD'
  durationDays: { type: Number, required: true },
  tasks: [taskSchema],
  completions: {
    type: Map,
    of: [String], // date string -> array of completed task IDs
    default: {},
  },
  freezesRemaining: { type: Number, default: 3 },
  streakFreezesUsed: {
    type: Map,
    of: Boolean, // date string -> true if a freeze was used that day
    default: {},
  },
  lastSettledDate: { type: String, default: null },
});

const Plan = mongoose.model('Plan', planSchema);


export default Plan;