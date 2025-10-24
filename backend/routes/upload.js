const express = require('express');
const multer = require('multer');
const path = require('path');
const Upload = require('../models/Upload');
const Assignment = require('../models/Assignment'); // Make sure you require the Assignment model

const router = express.Router();

// Configure Multer for file storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/'); // Ensure this directory exists
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`); // Specify the filename format
  }
});

const upload = multer({ storage });

// Serve files from the uploads directory
router.use('/uploads', express.static(path.join(__dirname, '../uploads')));

router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    const { projectId, purpose, email, employeeId } = req.body; // Ensure projectId is included here
    const fileUrl = `/uploads/${req.file.filename}`;

    const newUpload = new Upload({
      projectId,
      purpose,
      email,
      employeeId,
      date: new Date(),
      fileUrl
    });

    await newUpload.save();

    // Update the corresponding assignment to mark it as completed
    const assignment = await Assignment.findOne({ projectId });
    if (assignment) {
      assignment.completed = true;
      await assignment.save();
    }

    res.status(201).json({ message: 'File uploaded successfully', newUpload });
  } catch (error) {
    console.error('Error uploading file:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

router.get('/download/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    const upload = await Upload.findOne({ projectId });
    if (!upload) {
      return res.status(404).json({ message: 'File not found' });
    }

    const filePath = path.join(__dirname, '../uploads', path.basename(upload.fileUrl));
    res.download(filePath, (err) => {
      if (err) {
        console.error('Error downloading file:', err);
        res.status(500).json({ message: 'Internal Server Error' });
      }
    });
  } catch (error) {
    console.error('Error fetching file:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

module.exports = router;
