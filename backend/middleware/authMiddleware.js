const { verifyToken } = require('../utils/token');

// Every error answer has the shape { success: false, code, message },
// so a page can react to the code (e.g. TOKEN_EXPIRED → send the user back to the login page).

// Authenticate: verify JWT token
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, code: 'NO_TOKEN', message: 'Unauthorized: No token' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyToken(token);   // HS256 only, checks issuer, audience and expiry
    req.user = decoded; // { id, role, sub, iss, aud, iat, exp }
    next();
  } catch (err) {
    if (err && err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        code: 'TOKEN_EXPIRED',
        message: 'Your session has expired. Please log in again.'
      });
    }
    return res.status(401).json({ success: false, code: 'INVALID_TOKEN', message: 'Invalid token' });
  }
};

// Authorize: check if user role is allowed
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, code: 'FORBIDDEN', message: 'Forbidden: Insufficient rights' });
    }
    next();
  };
};

module.exports = { authenticate, authorize };
