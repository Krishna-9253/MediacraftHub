const mongoose = require('mongoose');

const uploadSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  purpose: { type: String, required: true },
  email: { type: String, required: true },
  employeeId: { type: String, required: true },
  date: { type: Date, default: Date.now },
  fileUrl: { type: String, required: true }
});

module.exports = mongoose.model('Upload', uploadSchema);
