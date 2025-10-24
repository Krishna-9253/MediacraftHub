const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const multer = require('multer');
const VideoEditing = require('../models/videoEditing');
const ContentWriting = require('../models/contentWriting');
const VoiceOver = require('../models/voiceOver');
const Employee = require('../models/Employee');
const Assignment = require('../models/Assignment');
const authenticateEmployee = require('../middleware/authenticateEmployee');
require('dotenv').config();
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const jwtSecret = process.env.JWT_SECRET;
const EMAIL_USERNAME = process.env.EMAIL_USERNAME;
const EMAIL_PASSWORD = process.env.EMAIL_PASSWORD;


router.get('/works', authenticateEmployee, async (req, res) => {
  try {
    const { employeeId } = req.user; // Get employeeId from authenticated user

    // Fetch all assignments for the logged-in employee
    const assignments = await Assignment.find({ employeeId });

    const assignedWorks = assignments.length;
    const doneWorks = assignments.filter(assignment => assignment.completed).length;
    const pendingWorks = assignedWorks - doneWorks;

    const pendingAssignments = assignments.filter(assignment => !assignment.completed).map(assignment => ({
      id: assignment._id,
      name: assignment.purpose,
      deadline: assignment.deadline
    }));

    res.status(200).json({
      assigned: assignedWorks,
      done: doneWorks,
      pending: pendingWorks,
      pendingWorks: pendingAssignments
    });
  } catch (error) {
    console.error('Error fetching works:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Route to fetch completed assignments
router.get('/assignments/completed', async (req, res) => {
  try {
    const completedAssignments = await Assignment.find({ completed: true })
      .select('employeeId pricing purpose');

    res.status(200).json(completedAssignments);
  } catch (error) {
    console.error('Error fetching completed assignments:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Route to fetch completed assignments for logged-in employee
router.get('/tasks/completed', authenticateEmployee, async (req, res) => {
  try {
    const { employeeId } = req.user;

    const completedAssignments = await Assignment.find({ employeeId, completed: true });
    res.status(200).json(completedAssignments);
  } catch (error) {
    console.error('Error fetching completed assignments:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET employee details by employeeId
router.get('/employees/:employeeId', async (req, res) => {
  try {
    const { employeeId } = req.params;
    const employee = await Employee.findById(employeeId);
    if (!employee) {
      console.error(`Employee not found: ${employeeId}`);
      return res.status(404).json({ message: 'Employee not found' });
    }
    res.status(200).json(employee);
  } catch (error) {
    console.error(`Error fetching employee details for ID ${employeeId}:`, error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// PUT update employee details by employeeId and endpoint
router.put('/employees/:endpoint/:employeeId', async (req, res) => {
  const { endpoint, employeeId } = req.params;
  const updatedData = req.body;

  const allowedEndpoints = ['name', 'city', 'state', 'services', 'languages', 'portfolioLink'];

  if (!allowedEndpoints.includes(endpoint)) {
    return res.status(400).json({ message: 'Invalid endpoint' });
  }

  try {
    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Update the employee object with allowed fields
    employee[endpoint] = updatedData[endpoint];

    // Save the updated employee object
    await employee.save();

    res.status(200).json(employee);
  } catch (error) {
    console.error(`Error updating ${endpoint} for employeeId ${employeeId}:`, error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Fetch project IDs based on email
router.get('/projectIds/:email', async (req, res) => {
  const { email } = req.params;

  try {
    // Find all projects associated with the user's email
    const videoEditingProjects = await VideoEditing.find({ email });
    const contentWritingProjects = await ContentWriting.find({ email });
    const voiceOverProjects = await VoiceOver.find({ email });

    // Combine all project IDs into a single array
    const projectIds = [
      ...videoEditingProjects.map(project => project._id),
      ...contentWritingProjects.map(project => project._id),
      ...voiceOverProjects.map(project => project._id)
    ];

    res.status(200).json({ projectIds });
  } catch (error) {
    console.error('Error fetching project IDs:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.get('/assignments/projects/:projectId', async (req, res) => {
  const { projectId } = req.params;

  try {
    const workStatuses = await Assignment.find({ projectId });

    if (!workStatuses || workStatuses.length === 0) {
      console.log(`No work statuses found for projectId: ${projectId}`);
      return res.status(404).json({ message: 'Work statuses not found for this project ID' });
    }

    res.status(200).json(workStatuses);
  } catch (error) {
    console.error('Error fetching work statuses:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Route to fetch all assignments with progress and employee names
router.get('/assignments/progress', async (req, res) => {
  try {
    const assignments = await Assignment.find();
    const assignmentsWithProgress = await Promise.all(assignments.map(async (assignment) => {
      const employee = await Employee.findById(assignment.employeeId);
      return {
        _id: assignment._id,
        employeeName: employee ? employee.name : 'Unknown', // Use employee name or 'Unknown' if employee not found
        purpose: assignment.purpose,
        progress: assignment.progress
      };
    }));
    res.status(200).json(assignmentsWithProgress);
  } catch (error) {
    console.error('Error fetching assignments:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.put('/assignments/:projectId', async (req, res) => {
  const { projectId } = req.params;
  const { progress } = req.body;

  console.log(`Received request to update project ${projectId} with progress ${progress}`);

  try {
    // Find the assignment by project ID
    const assignment = await Assignment.findOne({ projectId });

    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    // Update the progress of the assignment
    assignment.progress = progress;

    // Save the updated assignment
    await assignment.save();

    res.status(200).json({ message: 'Progress updated successfully', assignment });
  } catch (error) {
    console.error('Error updating progress:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Route for fetching employee projects
router.get('/employee/projects', authenticateEmployee, async (req, res) => {
  try {
    const { employeeId } = req.query;

    // Fetch assignments assigned to the logged-in employee based on employeeId
    const assignments = await Assignment.find({ employeeId, completed: false }).select('projectId');

    // Extract project IDs from assignments
    const projectIds = assignments.map(assignment => assignment.projectId);

    // Fetch projects based on the project IDs
    const videoEditingProjects = await VideoEditing.find({ _id: { $in: projectIds } }).select('purpose email');
    const contentWritingProjects = await ContentWriting.find({ _id: { $in: projectIds } }).select('purpose email');
    const voiceOverProjects = await VoiceOver.find({ _id: { $in: projectIds } }).select('purpose email');

    // Combine all projects into a single array
    const allPurposes = [
      ...videoEditingProjects.map(project => ({ _id: project._id, purpose: project.purpose, email: project.email })),
      ...contentWritingProjects.map(project => ({ _id: project._id, purpose: project.purpose, email: project.email })),
      ...voiceOverProjects.map(project => ({ _id: project._id, purpose: project.purpose, email: project.email }))
    ];

    res.status(200).json(allPurposes);
  } catch (error) {
    console.error('Error fetching project purposes:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.get('/projects', async (req, res) => {
  try {
    // Fetch all projects along with their relevant details and creation dates
    const videoEditingProjects = await VideoEditing.find().select('_id purpose pricing duration videoPaths createdAt');
    const contentWritingProjects = await ContentWriting.find().select('_id purpose pricing numberOfWords language createdAt');
    const voiceOverProjects = await VoiceOver.find().select('_id purpose pricing duration language voice createdAt');

    // Fetch assignments
    const assignments = await Assignment.find().select('projectId isAccepted');

    // Combine projects with their assignment status
    const projectsWithStatus = [
      ...videoEditingProjects.map(project => ({
        ...project.toObject(),
        projectType: 'VideoEditing',
        isAccepted: assignments.some(assignment => assignment.projectId.equals(project._id) && assignment.isAccepted),
      })),
      ...contentWritingProjects.map(project => ({
        ...project.toObject(),
        projectType: 'ContentWriting',
        isAccepted: assignments.some(assignment => assignment.projectId.equals(project._id) && assignment.isAccepted),
      })),
      ...voiceOverProjects.map(project => ({
        ...project.toObject(),
        projectType: 'VoiceOver',
        isAccepted: assignments.some(assignment => assignment.projectId.equals(project._id) && assignment.isAccepted),
      })),
    ];

    // Sort projects by creation date (newest first)
    projectsWithStatus.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.status(200).json(projectsWithStatus);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Fetch all video editing projects
router.get('/videoEditingProjects', async (req, res) => {
  try {
    const videoEditingProjects = await VideoEditing.find();
    res.status(200).json(videoEditingProjects);
  } catch (error) {
    console.error('Error fetching video editing projects:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Fetch all content writing projects
router.get('/contentWritingProjects', async (req, res) => {
  try {
    const contentWritingProjects = await ContentWriting.find();
    res.status(200).json(contentWritingProjects);
  } catch (error) {
    console.error('Error fetching content writing projects:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Fetch all voice over projects
router.get('/voiceOverProjects', async (req, res) => {
  try {
    const voiceOverProjects = await VoiceOver.find();
    res.status(200).json(voiceOverProjects);
  } catch (error) {
    console.error('Error fetching voice over projects:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Assign a project to an employee
router.patch('/assignProject/:projectId/:employeeId', async (req, res) => {
  const { projectId, employeeId } = req.params;

  try {
    let project = await VideoEditing.findById(projectId)
      || await ContentWriting.findById(projectId)
      || await VoiceOver.findById(projectId);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const assignedDate = new Date();
    const deadline = new Date(assignedDate);
    deadline.setDate(deadline.getDate() + 3);

    const assignment = new Assignment({
      projectId,
      employeeId,
      duration: project.duration,
      purpose: project.purpose,
      pricing: project.pricing,
      numberOfWords: project.numberOfWords,
      videoPaths: project.videoPaths,
      assignedDate,
      deadline,
      isAccepted: project.isAccepted
    });

    await assignment.save();

    res.status(200).json({ message: 'Project assigned successfully', assignment });
  } catch (error) {
    console.error('Error assigning project:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.get('/assignments', authenticateEmployee, async (req, res) => {
  try {
    const employeeId = req.user.employeeId || req.user._id; // Ensure you have the correct field here

    const assignments = await Assignment.find({ employeeId });

    const detailedAssignments = await Promise.all(assignments.map(async (assignment) => {
      let projectDetails;
      const { projectType, projectId, assignedDate, deadline, isAccepted } = assignment;

      if (projectType === 'VideoEditing') {
        projectDetails = await VideoEditing.findById(projectId);
      } else if (projectType === 'ContentWriting') {
        projectDetails = await ContentWriting.findById(projectId);
      } else if (projectType === 'VoiceOver') {
        projectDetails = await VoiceOver.findById(projectId);
      }

      return {
        ...assignment.toObject(),
        projectDetails,
        assignedDate, 
        deadline, 
        isAccepted, 
      };
    }));

    res.status(200).json(detailedAssignments);
  } catch (error) {
    console.error('Error fetching assignments:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.put('/assignments/:id/accept', authenticateEmployee, async (req, res) => {
  const { id } = req.params;
  console.log(`Received request to accept assignment with ID: ${id}`);

  try {
    const assignment = await Assignment.findByIdAndUpdate(
      id,
      { isAccepted: true },
      { new: true }
    );

    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    res.json(assignment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Fetch all employees
router.get('/employees', async (req, res) => {
  try {
    const employees = await Employee.find();
    res.status(200).json(employees);
  } catch (error) {
    console.error('Error fetching employees:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Toggle employee acceptance status
router.patch('/toggleEmployeeStatus/:id', async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).send('Employee not found');
    }
    employee.isAccepted = req.body.isAccepted;
    await employee.save();
    res.json({ message: 'Employee status updated successfully' });
  } catch (err) {
    res.status(500).send(err);
  }
});

// Route to accept an employee
router.patch('/acceptEmployee/:id', async (req, res) => {
  try {
    const { id } = req.params;
    // Update the employee's isAccepted status to true
    const employee = await Employee.findByIdAndUpdate(id, { isAccepted: true }, { new: true });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    res.status(200).json({ message: 'Employee accepted successfully', employee });
  } catch (error) {
    console.error('Error accepting employee:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});


// Route to decline (delete) an employee
router.delete('/declineEmployee/:id', async (req, res) => {
  try {
    const { id } = req.params;
    // Find and delete the employee by id
    const employee = await Employee.findByIdAndDelete(id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    res.status(200).json({ message: 'Employee declined successfully' });
  } catch (error) {
    console.error('Error declining employee:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});


// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization;

  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    req.employeeId = decoded.employeeId; // Add decoded employee ID to request object
    next();
  } catch (error) {
    console.error('Token verification error:', error);
    return res.status(401).json({ message: 'Unauthorized' });
  }
};


// GET /api/auth/employee/:employeeId - Fetch employee details by ID
router.get('/employee/:employeeId', verifyToken, async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.employeeId); // Fetch employee by ID
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    res.json(employee); // Send employee data as JSON response
  } catch (error) {
    console.error('Error fetching employee:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

router.post('/uploadContent', async (req, res) => {
  const { email, purpose, numberOfWords, pricing, language } = req.body;

  if (!email || !purpose || !numberOfWords || !pricing || !language) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  if (typeof numberOfWords !== 'number' || typeof pricing !== 'number') {
    return res.status(400).json({ error: 'Invalid data type for numberOfWords or pricing' });
  }

  try {
    const newContent = new ContentWriting({
      email,
      purpose,
      numberOfWords,
      pricing,
      language,
    });

    await newContent.save();
    res.status(200).json({ message: 'Content writing details saved successfully.' });
  } catch (err) {
    console.error('Error saving content writing details:', err);
    res.status(500).json({ error: 'Error saving content writing details.' });
  }
});

// Configure multer for file storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/'); // Specify the directory to store uploaded files
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`); // Specify the filename format
  }
});

const upload = multer({ storage: storage });

// Handle file upload
router.post('/VEupload', upload.array('videos'), async (req, res) => {
  const { email, purpose, duration, pricing } = req.body;

  // If files are uploaded
  if (req.files && req.files.length > 0) {
    const videoPaths = req.files.map(file => file.path);

    try {
      // Find an existing document with the same email, purpose, duration, and pricing
      let videoEditing = await VideoEditing.findOne({ email, purpose, duration, pricing });

      if (videoEditing) {
        // If a document is found, append the new video paths
        videoEditing.videoPaths.push(...videoPaths);
      } else {
        // Otherwise, create a new document
        videoEditing = new VideoEditing({
          email,
          purpose,
          duration,
          pricing,
          videoPaths,
        });
      }

      // Save the document to the database
      await videoEditing.save();
      res.status(200).send('Video editing details and files uploaded successfully.');
    } catch (err) {
      console.error('Error saving video editing details:', err);
      res.status(500).send('Error saving video editing details.');
    }
  } else {
    res.status(400).send('No files were uploaded.');
  }
});

router.post('/VOupload', upload.array('videos'), async (req, res) => {
  try {
    const { email, purpose, language, voice, duration } = req.body; // Retrieve form data
    let { pricing } = req.body; // Retrieve pricing from form data

    // Retrieve uploaded file paths
    const videoPath = req.files.map(file => file.path);

    // Auto-fill pricing based on selected duration if not provided
    const durationPriceMap = {
      '1min': 500,
      '2min': 700,
      '5min': 1000,
      '10min': 1500,
      '30min': 3000
    };

    pricing = pricing || durationPriceMap[duration]; // Assign pricing if not provided

    // Check if all required fields are present
    if (!email || !purpose || !language || !voice || !duration || !pricing || !videoPath.length) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Create a new voice-over record
    const newVoiceOver = new VoiceOver({
      email,
      purpose,
      pricing,
      language,
      voice,
      duration,
      videoPath // Save all uploaded file paths
    });

    // Save the voice-over record to the database
    await newVoiceOver.save();

    return res.status(201).json({ message: 'Voice-over details saved successfully.' });
  } catch (error) {
    console.error('Error saving voice-over details:', error);
    return res.status(500).json({ error: 'Error saving voice-over details.' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // Find user by email in the database
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Compare the provided password with the hashed password stored in the database
    const isPasswordMatch = await bcrypt.compare(password, user.password);

    if (!isPasswordMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Login successful, generate JWT token using jwtSecret
    const token = jwt.sign({ userId: user._id }, jwtSecret);

    // Send the token back to the client along with other data
    res.status(200).json({ 
      success: true, 
      isAdmin: user.isAdmin, 
      name: user.name, // Include user's name in the response
      message: 'Login successful', 
      token 
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: EMAIL_USERNAME,
    pass: EMAIL_PASSWORD,
  },
});

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash the password before saving
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = new User({ name, email, password: hashedPassword, isVerified: false });
    await newUser.save();

    // Generate verification token
    const verificationToken = jwt.sign({ email }, jwtSecret, { expiresIn: '1h' });

    // Send verification email
    const verificationLink = `http://localhost:8000/api/auth/verify/${verificationToken}`;
    const mailOptions = {
      from: EMAIL_USERNAME,
      to: email,
      subject: 'Verify your email',
      html: `<p>Please verify your email by clicking the following link: <a href="${verificationLink}">Verify Email</a></p>`,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.error('Email sending error:', error);
        return res.status(500).json({ error: 'Failed to send verification email' });
      }
      res.status(201).json({ message: 'User registered successfully. Please check your email for verification.' });
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.get('/verify/:token', async (req, res) => {
  const { token } = req.params;
  console.log('Verifying user with token:', token);
  try {
    const decoded = jwt.verify(token, jwtSecret);
    const { email } = decoded;

    const user = await User.findOne({ email });
    if (!user) {
      console.error('Invalid or expired token');
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    user.isVerified = true;
    await user.save();

    res.redirect('/Success');
  } catch (error) {
    console.error('Verification error:', error);
    res.status(400).json({ error: 'Invalid or expired token' });
  }
});

module.exports = router;