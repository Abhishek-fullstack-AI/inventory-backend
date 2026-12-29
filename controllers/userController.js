import User from "../models/userModel.js";
import mongoose from "mongoose";
import generateToken from "../utils/generateToken.js";
import bcrypt from "bcryptjs";

import auth from "../config/firebaseAdmin.js";
import { randomBytes } from "crypto";

import transporter from "../config/emailConfig.js";

const allowedDepartments = [
  "Management",
  "Accounts",
  "Procurement",
  "Warehouse",
  "Production",
  "Maintenance",
  "Sales",
];

// Register User
export const registerUser = async (req, res) => {
  try {
    const { name, email, password, department } = req.body;

    if (
      !req.user?.email ||
      !email ||
      req.user.email.toLowerCase() !== email.trim().toLowerCase()
    ) {
      return res.status(403).json({
        error: "Registration email does not match the Firebase account.",
      });
    }

    if (!name || !password || !department) {
      return res.status(400).json({
        error: "Please provide all required registration fields.",
      });
    }

    if (!allowedDepartments.includes(department)) {
      return res.status(400).json({
        error: "Invalid department.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existUser) {
      return res.status(409).json({
        error: "User already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      department,
      isAdmin: false,
      isActive: true,
      procurement: false,
    });

    return res.status(201).json({
      message: "User registered successfully.",
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        department: newUser.department,
        isAdmin: newUser.isAdmin,
        isActive: newUser.isActive,
      },
    });

  } catch (err) {
    console.error("Registration error:", err);

    return res.status(500).json({
      error: err.message,
    });
  }
};


// Admin: Create Employee User

// Admin: Create Employee User
export const createUserByAdmin = async (req, res) => {
  let firebaseUser = null;
  let newUser = null;

  try {
    const { name, email, department } = req.body;

    // Validate required fields
    if (!name?.trim() || !email?.trim() || !department) {
      return res.status(400).json({
        error: "Name, email and department are required.",
      });
    }

    // Validate department
    if (!allowedDepartments.includes(department)) {
      return res.status(400).json({
        error: "Invalid department.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check MongoDB for existing user
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        error: "A user with this email already exists.",
      });
    }

    // Check Firebase for existing account
    try {
      await auth.getUserByEmail(normalizedEmail);

      return res.status(409).json({
        error: "A Firebase account with this email already exists.",
      });
    } catch (err) {
      if (err.code !== "auth/user-not-found") {
        throw err;
      }
    }

    // Generate temporary password
    const temporaryPassword = randomBytes(32).toString("hex");

    // Create Firebase account
    firebaseUser = await auth.createUser({
      email: normalizedEmail,
      password: temporaryPassword,
      displayName: name.trim(),
      emailVerified: false,
    });

    // Generate password reset link
    const passwordResetLink =
      await auth.generatePasswordResetLink(normalizedEmail);

    // Generate email verification link
    const emailVerificationLink =
      await auth.generateEmailVerificationLink(normalizedEmail);

    // Create MongoDB password hash
    const hashedPassword = await bcrypt.hash(
      temporaryPassword,
      10
    );

    // Create MongoDB user
    newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      department,
      isAdmin: false,
      isActive: true,
      procurement: false,
    });

    // Send onboarding email
    await transporter.sendMail({
      from: `"Inventory & Business Management System" <${process.env.EMAIL_USER}>`,
      to: normalizedEmail,
      subject: "Your Employee Account - Inventory & Business Management System",

      text: `
Hello ${name.trim()},

Your employee account has been created successfully.

Department: ${department}

Step 1: Set your account password using this link:

${passwordResetLink}

Step 2: Verify your email address using this link:

${emailVerificationLink}

After completing both steps, you can log in to the Inventory & Business Management System.

If you did not expect this email, please contact your administrator.

Regards,
Inventory & Business Management System
      `,
    });

    return res.status(201).json({
      message: "Employee account created and onboarding email sent successfully.",
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        department: newUser.department,
        isAdmin: newUser.isAdmin,
        isActive: newUser.isActive,
      },
    });

  } catch (err) {
    console.error("Admin user creation error:", err);

    // Roll back MongoDB record if created
    if (newUser) {
      try {
        await User.findByIdAndDelete(newUser._id);
      } catch (deleteError) {
        console.error("MongoDB rollback error:", deleteError);
      }
    }

    // Roll back Firebase account if created
    if (firebaseUser) {
      try {
        await auth.deleteUser(firebaseUser.uid);
      } catch (deleteError) {
        console.error("Firebase rollback error:", deleteError);
      }
    }

    return res.status(500).json({
      error: "Unable to create employee account or send onboarding email.",
    });
  }
};



// Sign In
export const signIn = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      email: email?.trim().toLowerCase(),
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        error: "Invalid Email and Password.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        error: "Your account has been deactivated.",
      });
    }

    const token = generateToken(user._id);

    return res.json({
      _id: user.id,
      name: user.name,
      email: user.email,
      department: user.department,
      isAdmin: user.isAdmin,
      isActive: user.isActive,
      procurement: user.procurement,
      token,
    });

  } catch (err) {
    console.error("Sign in error:", err);

    return res.status(500).json({
      error: err.message,
    });
  }
};

// Logout
export const logoutUser = async (req, res) => {
  try {
    res.cookie("token", "", {
      httpOnly: true,
      expires: new Date(0),
      sameSite: "lax",
      secure: false,
    });

    return res.json({
      message: "Logout successful",
    });

  } catch (err) {
    console.error("Logout error:", err);

    return res.status(500).json({
      error: err.message,
    });
  }
};

// Get Current User
export const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findOne({
      email: req.user.email,
    }).select("-password");

    if (!user) {
      return res.status(404).json({
        error: "User not found in the inventory database.",
      });
    }

    return res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      department: user.department,
      isAdmin: user.isAdmin,
      isActive: user.isActive,
      procurement: user.procurement,
    });

  } catch (err) {
    console.error("Get current user error:", err);

    return res.status(500).json({
      error: err.message,
    });
  }
};

// Admin: Get All Users
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({})
      .select("-password")
      .sort({ createdAt: -1 });

    return res.json(users);

  } catch (err) {
    console.error("Get all users error:", err);

    return res.status(500).json({
      error: err.message,
    });
  }
};

// Admin: Change User Department

export const updateUserDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const { department } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        error: "Invalid user ID.",
      });
    }

    // Prevent Admin from changing their own department
    if (req.dbUser._id.toString() === id) {
      return res.status(403).json({
        error: "You cannot change your own department.",
      });
    }

    if (!allowedDepartments.includes(department)) {
      return res.status(400).json({
        error: "Invalid department.",
      });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { department },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        error: "User not found.",
      });
    }

    return res.json({
      message: "User department updated successfully.",
      user,
    });

  } catch (err) {
    console.error("Update department error:", err);

    return res.status(500).json({
      error: err.message,
    });
  }
};


// Admin: Activate / Deactivate User
export const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        error: "Invalid user ID.",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        error: "isActive must be true or false.",
      });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        error: "User not found.",
      });
    }

    // Prevent deactivation of the last active Admin
    if (user.isAdmin && user.isActive && !isActive) {
      const activeAdminCount = await User.countDocuments({
        isAdmin: true,
        isActive: true,
      });

      if (activeAdminCount <= 1) {
        return res.status(400).json({
          error: "The last active Admin account cannot be deactivated.",
        });
      }
    }

    user.isActive = isActive;
    await user.save();

    const safeUser = await User.findById(id).select("-password");

    return res.json({
      message: `User ${isActive ? "activated" : "deactivated"} successfully.`,
      user: safeUser,
    });

  } catch (err) {
    console.error("Update user status error:", err);

    return res.status(500).json({
      error: err.message,
    });
  }
};

// Admin: Grant / Revoke Admin Privileges
export const updateUserAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { isAdmin } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        error: "Invalid user ID.",
      });
    }

    if (typeof isAdmin !== "boolean") {
      return res.status(400).json({
        error: "isAdmin must be true or false.",
      });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        error: "User not found.",
      });
    }

    // Prevent removal of the last active Admin
    if (user.isAdmin && user.isActive && !isAdmin) {
      const activeAdminCount = await User.countDocuments({
        isAdmin: true,
        isActive: true,
      });

      if (activeAdminCount <= 1) {
        return res.status(400).json({
          error: "The last active Admin cannot lose Admin privileges.",
        });
      }
    }

    user.isAdmin = isAdmin;
    await user.save();

    const safeUser = await User.findById(id).select("-password");

    return res.json({
      message: isAdmin
        ? "Admin privileges granted successfully."
        : "Admin privileges revoked successfully.",
      user: safeUser,
    });

  } catch (err) {
    console.error("Update Admin privileges error:", err);

    return res.status(500).json({
      error: err.message,
    });
  }
};
