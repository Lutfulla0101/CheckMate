import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    title: { type: String, default: 'CM' },
    elo: {
      rapid: { type: Number, default: 1600 },
      blitz: { type: Number, default: 1600 },
      bullet: { type: Number, default: 1550 },
      puzzle: { type: Number, default: 1700 },
    },
    smCoins: { type: Number, default: 500 },
    joinedTournaments: [{ type: String }],
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
