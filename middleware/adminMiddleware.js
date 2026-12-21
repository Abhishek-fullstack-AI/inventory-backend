
export const adminMiddleware = (req, res, next) => {

  if (!req.dbUser) {
    return res.status(401).json({
      error: "User information not found."
    });
  }

  if (!req.dbUser.isAdmin) {
    return res.status(403).json({
      error: "Access denied. Admin privileges required."
    });
  }

  next();
};
