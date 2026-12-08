// Role-based access control. Must run AFTER authGuard (needs req.user).
// Usage: authorize('doctor') or authorize('doctor', 'admin')
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. This action requires role: ${roles.join(' or ')}.`,
      });
    }
    return next();
  };
}

module.exports = authorize;
