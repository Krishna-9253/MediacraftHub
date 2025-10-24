const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');
const Assignment = require('../models/Assignment');

// @route   POST api/feedback
// @desc    Submit feedback
// @access  Public (or protect it as needed)
router.post('/', async (req, res) => {
  const { projectId, userEmail, rating, message } = req.body;

  try {
    // Fetch employee ID from the assignments collection based on projectId
    const assignment = await Assignment.findOne({ projectId });

    if (!assignment) {
      return res.status(404).json({ msg: 'Assignment not found' });
    }

    const employeeId = assignment.employeeId;

    const newFeedback = new Feedback({
      projectId,
      userEmail,
      employeeId,
      rating,
      message
    });

    const feedback = await newFeedback.save();
    res.json(feedback);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/feedback/assignments/projects/:projectId
// @desc    Get project purpose by projectId
// @access  Public (or protect it as needed)
router.get('/assignments/projects/:projectId', async (req, res) => {
  try {
    const assignment = await Assignment.findOne({ projectId: req.params.projectId });
    if (!assignment) {
      return res.status(404).json({ msg: 'Project not found' });
    }
    res.json({ purpose: assignment.purpose });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/feedback
// @desc    Get all feedback
// @access  Public (or protect it as needed)
router.get('/', async (req, res) => {
  try {
    const feedbackData = await Feedback.find();
    res.json(feedbackData);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
