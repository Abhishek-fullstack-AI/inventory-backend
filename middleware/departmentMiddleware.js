
export const departmentMiddleware = (...allowedDepartments) => {

  return (req, res, next) => {

    if (!req.dbUser) {
      return res.status(401).json({
        error: "User information not found."
      });
    }

    // Admins can access all department resources
    if (req.dbUser.isAdmin) {
      return next();
    }

    if (!allowedDepartments.includes(req.dbUser.department)) {
      return res.status(403).json({
        error: "Access denied. Your department does not have permission."
      });
    }

    next();
  };
};
