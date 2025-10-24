const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const bcrypt = require('bcryptjs');
const Employee = require('../models/Employee'); // Assuming you have an Employee model

const jwtSecret = process.env.JWT_SECRET;
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USERNAME,
    pass: process.env.EMAIL_PASSWORD,
  },
});

// Route to handle employee registration
router.post('/registerEmployee', async (req, res) => {
  const { name, email, password, city, state, phone, selectedServices, selectedLanguages, portfolioLink } = req.body;

  try {
    // Check if employee already exists
    const existingEmployee = await Employee.findOne({ email });
    if (existingEmployee) {
      return res.status(400).json({ error: 'Employee already exists' });
    }

    // Hash the password before saving
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate verification token
    const verificationToken = jwt.sign({ email }, jwtSecret, { expiresIn: '1h' });

    // Create new employee with hashed password and verification token
    const newEmployee = new Employee({
      name,
      email,
      password: hashedPassword,
      city,
      state,
      phone,
      services: selectedServices,
      languages: selectedLanguages,
      portfolioLink,
      isVerified: false, // Initialize isVerified field for email verification
      verificationToken,
      verificationTokenExpires: Date.now() + 3600000 // 1 hour
    });

    // Save employee to database
    await newEmployee.save();

    // Send verification email
    const verificationLink = `http://localhost:8000/api/employeeAuth/verifyEmployee/${verificationToken}`; // Adjust URL as per your setup
    const mailOptions = {
      from: process.env.EMAIL_USERNAME,
      to: email,
      subject: 'Verify your email',
      html: `<p>Please verify your email by clicking the following link: <a href="${verificationLink}">Verify Email</a></p>`,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.error('Email sending error:', error);
        return res.status(500).json({ error: 'Failed to send verification email' });
      }
      res.status(201).json({ message: 'Employee registered successfully. Please check your email for verification.' });
    });
  } catch (error) {
    console.error('Error registering employee:', error);
    res.status(500).json({ error: 'Employee registration failed' });
  }
});

// Route to handle verification of employee email
router.get('/verifyEmployee/:token', async (req, res) => {
  const { token } = req.params;
  console.log('Verifying employee with token:', token);
  try {
    const decoded = jwt.verify(token, jwtSecret);
    const { email } = decoded;

    const employee = await Employee.findOne({ email, verificationToken: token, verificationTokenExpires: { $gt: Date.now() } });
    if (!employee) {
      console.error('Invalid or expired token');
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    employee.isVerified = true;
    employee.verificationToken = undefined;
    employee.verificationTokenExpires = undefined;
    await employee.save();

    res.status(200).json({ message: 'Employee email verified successfully' });
  } catch (error) {
    console.error('Employee Verification error:', error);
    res.status(400).json({ error: 'Invalid or expired token' });
  }
});

// Route to handle employee login
router.post('/loginEmployee', async (req, res) => {
  const { email, password } = req.body;

  try {
    const employee = await Employee.findOne({ email });

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Invalid email or password.' });
    }

    if (!employee.isAccepted) {
      return res.status(403).json({ success: false, message: 'Employee not accepted by admin.' });
    }
    
    const isPasswordMatch = await bcrypt.compare(password, employee.password);

    if (!isPasswordMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = jwt.sign({ employeeId: employee._id, name: employee.name }, jwtSecret);

    res.status(200).json({ success: true, message: 'Login successful', token });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Internal server error. Please try again later.' });
  }
});

module.exports = router;
