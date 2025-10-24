const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
    projectId: { type: mongoose.Schema.Types.ObjectId, required: true },
    employeeId: { type: mongoose.Schema.Types.ObjectId, required: true },
    purpose: { type: String, required: true },
    assignedDate: { type: Date, default: Date.now },
    deadline: { type: Date, required: true },
    duration: { type: String},
    numberOfWords: {type: String},
    pricing: { type: String},
    videoPaths: { type: [String]}, // Assuming videoPaths are strings
    isAccepted: {type: Boolean, default: false},
    progress: { type: Number, default: 0 },
    completed: { type: Boolean, default: false } // New field
});

module.exports = mongoose.model('Assignment', assignmentSchema);
