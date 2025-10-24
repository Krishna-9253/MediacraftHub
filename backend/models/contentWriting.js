const mongoose = require('mongoose');

const contentWritingSchema = new mongoose.Schema({
  email: { type: String, required: true },
  purpose: { type: String, required: true },
  numberOfWords: { type: String, required: true },
  pricing: { type: Number, required: true },
  language: { type: String, required: true },
  createdAt: {
    type: Date,
    default: Date.now
}
});

module.exports = mongoose.model('ContentWriting', contentWritingSchema);
