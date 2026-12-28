
import admin from "../config/firebaseAdmin.js";
import User from "../models/userModel.js";

export const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Not authorized. Please login."
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decodedToken = await admin.verifyIdToken(token);

    req.user = {
      id: decodedToken.uid,
      uid: decodedToken.uid,
      email: decodedToken.email,
      emailVerified: decodedToken.email_verified,
    };

    // Allow unverified Firebase users only during registration
    if (
      !req.user.emailVerified &&
      req.originalUrl.includes("/registerUser")
    ) {
      return next();
    }

    if (!req.user.emailVerified) {
      return res.status(403).json({
        error: "Please verify your email before accessing this feature."
      });
    }

    // Load the corresponding MongoDB user
    const dbUser = await User.findOne({
      email: req.user.email
    }).select("-password");

    if (!dbUser) {
      return res.status(404).json({
        error: "User not found in the inventory database."
      });
    }

    //Verified Users also get their MongoDB user profile which they pass on to adminMiddleware and departmentMiddleware using next()

   // Block deactivated users
    
    if (!dbUser.isActive) {
      return res.status(403).json({
        error: "Your account has been deactivated. Please contact the administrator."
      });
    }

    req.dbUser = dbUser;

    next();

  } catch (err) {
    console.error("Authentication failed:", err.message);

    return res.status(401).json({
      error: "Invalid or expired Firebase token."
    });
  }
};
