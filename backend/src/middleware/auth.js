const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'rakta-vriksha-dev-secret-change-in-prod';

function verifyToken(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = {
      ...decoded,
      userId: decoded.userId || decoded.id,
      id: decoded.id || decoded.userId
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function optionalAuth(req, _res, next) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(header.slice(7), JWT_SECRET);
      req.user = {
        ...decoded,
        userId: decoded.userId || decoded.id,
        id: decoded.id || decoded.userId
      };
    } catch {
      // Ignore invalid optional token
    }
  }
  return next();
}

function requireRole(...rolesInput) {
  const roles = rolesInput.flat().map((r) => r.toUpperCase());
  return (req, res, next) => {
    if (!req.user || !roles.includes((req.user.role || '').toUpperCase())) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    return next();
  };
}

module.exports = {
  verifyToken,
  authenticate: verifyToken,
  optionalAuth,
  requireRole,
  authorizeRoles: requireRole,
  JWT_SECRET
};
