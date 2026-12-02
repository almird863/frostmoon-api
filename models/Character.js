import mongoose from 'mongoose';

// The sheet itself lives in `data`, already checked by validation.js.
// The other fields are copies that make the roster list cheap to build.
const characterSchema = new mongoose.Schema(
  {
    // The front end creates the id, so a sheet keeps the same id from the first save
    _id: { type: String, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, default: '' },
    race: String,
    role: String,
    hasPortrait: { type: Boolean, default: false },
    thumb: { type: String, default: '' },
    problems: { type: [String], default: [] },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);

export const Character = mongoose.model('Character', characterSchema);