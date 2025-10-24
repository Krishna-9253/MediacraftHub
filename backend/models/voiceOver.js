const mongoose = require('mongoose');

// Define the schema
const VoiceOverSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true
    },
    purpose: {
        type: String,
        required: true
    },
    pricing: {
        type: Number, // Changed to Number to store price as numeric value
        required: true
    },
    language: {
        type: String,
        required: true
    },
    voice: {
        type: String,
        required: true
    },
    videoPath: {
        type: [String],
        required: true
    },
    duration: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Create model
const VoiceOver = mongoose.model('VoiceOver', VoiceOverSchema);

module.exports = VoiceOver;
