const jwt = require('jsonwebtoken');
const User = require('../models/User');
require('dotenv').config();

const authMiddleware = async (req, res, next) => {
  const token = req.header('Authorization');

  if (!token) {
    return res.status(401).json({ message: 'Authorization token is missing' });
  }

  // Validate token format
  if (!/^Bearer /.test(token)) {
    return res.status(401).json({ message: 'Invalid token format' });
  }

  const tokenString = token.split(' ')[1]; // Extract token string

  try {
    // Verify the JWT token
    const decoded = jwt.verify(tokenString, process.env.JWT_SECRET);

    // Find the user by the decoded user ID
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // Attach the user object to the request for further use
    req.user = user;

    // Call the next middleware
    next();
  } catch (error) {
    // Log the error message along with the error object
    console.error('Authentication error:', error.message);
    res.status(401).json({ message: 'Unauthorized' });
  }
};

module.exports = authMiddleware;
