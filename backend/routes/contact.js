// routes/contact.js
const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const Contact = require('../models/Contact');

// Nodemailer configuration
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USERNAME,
    pass: process.env.EMAIL_PASSWORD,
  },
});

router.post('/send', async (req, res) => {
  const { name, email, subject, message } = req.body;

  // Save contact form submission to the database
  const newContact = new Contact({ name, email, subject, message });

  try {
    await newContact.save();

    const mailOptions = {
      from: email,
      to: process.env.RECEIVER_EMAIL, // Your email address to receive the messages
      subject: `Contact Us Form: ${subject}`,
      text: `Name: ${name}\nEmail: ${email}\nMessage: ${message}`,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        return res.status(500).json({ error: 'Failed to send email' });
      }
      res.status(200).json({ message: 'Email sent successfully and form submission saved' });
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save form submission' });
  }
});

module.exports = router;
