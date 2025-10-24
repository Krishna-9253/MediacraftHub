const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const uploadRoutes = require('./routes/upload');
const feedbackRoutes = require('./routes/feedback');
const employeeRoutes = require('./routes/employeeAuth');
const passwordRoutes = require('./routes/password');
const empPasswordRoutes = require('./routes/empPassword');
const contactRoute = require('./routes/contact');
const manageServicesRoute = require('./routes/manageServices'); // Include manageServicesRoute
require('dotenv').config();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8000;
const mongoURI = 'mongodb://127.0.0.1:27017/mydatabase';

app.use(express.json());
app.use(cors());

mongoose.connect(mongoURI);

mongoose.connection.on('connected', () => {
  console.log('Connected to MongoDB');
});

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api', uploadRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api', manageServicesRoute);
app.use('/api/employeeAuth',employeeRoutes);
app.use('/api/passwordAuth',passwordRoutes)
app.use('/api/empPasswordAuth',empPasswordRoutes)
app.use('/api/contact',contactRoute);

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
