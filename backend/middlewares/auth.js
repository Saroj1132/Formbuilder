const adminAuth = (req, res, next) => {
  const token = req.headers['authorization'];
  
  if (!token) {
    return res.status(401).json({ error: 'No authorization token provided' });
  }

  const adminToken = process.env.ADMIN_TOKEN || 'admin_secret_token_123';
  
  if (token === `Bearer ${adminToken}` || token === adminToken) {
    next();
  } else {
    res.status(403).json({ error: 'Invalid admin token' });
  }
};

module.exports = { adminAuth };
