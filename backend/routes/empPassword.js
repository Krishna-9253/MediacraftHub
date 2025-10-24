const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const Employee = require('../models/Employee');

// Nodemailer configuration
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USERNAME,
    pass: process.env.EMAIL_PASSWORD,
  },
});

// Route to handle password reset request for employee
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  try {
    const employee = await Employee.findOne({ email });

    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    const token = crypto.randomBytes(20).toString('hex');
    employee.resetPasswordToken = token;
    employee.resetPasswordExpires = Date.now() + 3600000; // 1 hour

    await employee.save();

    const resetLink = `http://localhost:3000/reset-Emppassword/${token}`;
    const mailOptions = {
      from: process.env.EMAIL_USERNAME,
      to: email,
      subject: 'Password Reset Request',
      html: `<p>You are receiving this email because a password reset request was made for your account.</p>
             <p>Please click this <a href="${resetLink}">link</a> to reset your password. The link will expire in 1 hour.</p>`,
    };

    await transporter.sendMail(mailOptions);

    res.status(200).json({ message: 'Password reset instructions sent to employee email' });
  } catch (error) {
    console.error('Password reset error:', error);
    res.status(500).json({ error: 'Failed to initiate password reset for employee' });
  }
});

// Route to handle password reset submission for employee
router.post('/reset-password/:token', async (req, res) => {
  try {
    const token = req.params.token;
    const { newPassword } = req.body;

    const employee = await Employee.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!employee) {
      return res.status(400).json({ error: 'Password reset token is invalid or has expired.' });
    }

    // Hash the new password before saving
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    employee.password = hashedPassword;
    employee.resetPasswordToken = undefined;
    employee.resetPasswordExpires = undefined;

    await employee.save();

    res.status(200).json({ message: 'Password reset successful for employee.' });
  } catch (error) {
    console.error('Password reset error for employee:', error);
    res.status(500).json({ error: 'Failed to reset password for employee. Please try again.' });
  }
});

module.exports = router;
