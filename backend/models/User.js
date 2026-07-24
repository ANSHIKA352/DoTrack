import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
  },

  name: {
    type: String,
    required: true,
  },
  
  password: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },

  hasSeenOnboarding: {
    type: Boolean,
    default: false,
  },
  
  aiGenerationsDate: { type: String, default: null },
  aiGenerationsCount: { type: Number, default: 0 },
});



const User = mongoose.model('User', userSchema);


export default User;