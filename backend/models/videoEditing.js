// models/schemas.js
const mongoose = require('mongoose');

const videoEditingSchema = new mongoose.Schema({
  email: String,
  purpose: String,
  duration: String,
  pricing: String,
  videoPaths: [String],
  createdAt: {
    type: Date,
    default: Date.now
}
});

module.exports = mongoose.model('VideoEditing', videoEditingSchema);
