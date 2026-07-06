import { config } from 'dotenv'; config()
import UserModel from "../model/user.model.js";
import bcrypt from "bcryptjs";
import jwt from 'jsonwebtoken';
import transporter from '../utils/Email.config.js';
import axios from 'axios';
import { sendErrorResponse, sendNotFoundResponse, sendSuccessResponse } from '../utils/Response.utils.js';

export class AuthController {
  static JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret";
  static otpMap = new Map(); // For temporary registration data

  // Helper to generate token
  static generateToken(user) {
    const payload = {
      id: user._id,
      email: user.email,
      role: user.role
    };

    return jwt.sign(payload, AuthController.JWT_SECRET, { expiresIn: "7d" });
  }

  // 1. Send OTP (For both Login & Register)
  static async sendOtp(req, res) {
    try {
      const { email, role } = req.body;

      if (!email || !/.+@.+\..+/.test(email)) {
        return res.status(400).json({
          success: false,
          message: "A valid email address is required!"
        });
      }

      const otp = Math.floor(1000 + Math.random() * 8000);
      const otpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

      // Check if user exists
      const existingUser = await UserModel.findOne({ email });

      if (existingUser) {
        if (existingUser.isUserDeleted) {
          return res.status(403).json({
            success: false,
            message: "Account is deleted. Please contact support to reactivate."
          });
        }
        // LOGIN FLOW: Save OTP to existing user
        existingUser.otp = otp;
        existingUser.resetOtpExpiry = otpExpiry;
        await existingUser.save();
      } else {
        // REGISTER FLOW: Store in Map instead of DB
        AuthController.otpMap.set(email, {
          otp,
          expiry: otpExpiry,
          role: role || "user" // Default role is user
        });
      }

      // Send OTP via Email
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: "Your OTP for Login/Registration",
        html: `<p>Your OTP is: <strong>${otp}</strong>.</p><p>It will expire in 5 minutes.</p>`
      };
      await transporter.sendMail(mailOptions);

      console.log(`OTP for ${email}: ${otp}`);

      return res.status(200).json({
        success: true,
        message: "OTP sent successfully to email!",
        existingUser,
        otp: otp // Returning OTP for development convenience
      });

    } catch (error) {
      console.error("Send OTP Error:", error.message);
      return res.status(500).json({
        success: false,
        message: "Error sending OTP",
        error: error.message
      });
    }
  }

  // 2. Verify OTP & Login/Register
  static async verifyOtp(req, res) {
    try {
      const { email, otp } = req.body;

      if (!email || !otp) {
        return res.status(400).json({
          success: false,
          message: "Email and OTP are required!"
        });
      }

      let user = await UserModel.findOne({ email });

      if (user) {
        if (user.isUserDeleted) {
          return res.status(403).json({
            success: false,
            message: "Account is deleted. Please contact support to reactivate."
          });
        }
        // --- LOGIN VERIFICATION ---
        if (user.otp !== Number(otp) || new Date() > user.resetOtpExpiry) {
          return res.status(400).json({
            success: false,
            message: "Invalid or expired OTP!"
          });
        }
        // Clear OTP
        user.otp = null;
        user.resetOtpExpiry = null;
        user.verified = true;
        await user.save();
      } else {
        // --- REGISTRATION VERIFICATION ---
        const tempData = AuthController.otpMap.get(email);

        if (!tempData || tempData.otp !== Number(otp) || new Date() > tempData.expiry) {
          return res.status(400).json({
            success: false,
            message: "Invalid or expired OTP!"
          });
        }

        // OTP Valid - Now Save User to DB
        user = await UserModel.create({
          email,
          role: tempData.role,
          verified: true
        });

        // Clear Map
        AuthController.otpMap.delete(email);
      }

      const token = AuthController.generateToken(user);

      // Set Tokens in Cookies
      res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      res.cookie("accessToken", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      const userObj = user.toObject();

      return res.status(200).json({
        success: true,
        message: user.isNew ? "Registered and logged in successfully" : "Logged in successfully",
        user: userObj,
        token
      });

    } catch (error) {
      console.error("Verify OTP Error:", error.message);
      return res.status(500).json({
        success: false,
        message: "Error verifying OTP",
        error: error.message
      });
    }
  }

  static async getUser(req, res) {
    try {
      const id = req.user._id;

      const user = await UserModel.findById(id).select("-otp -resetOtpExpiry -password");
      if (!user) {
        return sendNotFoundResponse(res, "User not found");
      }

      const userObj = user.toObject();

      return sendSuccessResponse(res, "User fetched successfully...", userObj);

    } catch (error) {
      console.error("Get User Error:", error.message);
      return res.status(500).json({
        success: false,
        message: "Error Fetching user Data",
        error: error.message
      });
    }
  }

  // 3. Google Login
  static async googleLogin(req, res) {
    try {
      const { uid, name, email, avatar } = req.body;

      if (!uid || !name || !email || !avatar) {
        return res.status(400).json({
          success: false,
          message: "uid, name, email & avatar are required!"
        });
      }

      let user = await UserModel.findOne({ email });
      let isNewUser = false;

      const nameParts = name ? name.split(" ") : [];
      const firstName = nameParts[0] || null;
      const lastName = nameParts.slice(1).join(" ") || null;

      if (user) {
        if (user.isUserDeleted) {
          return res.status(403).json({
            success: false,
            message: "Account is deleted. Please contact support to reactivate."
          });
        }
        // Update user info if it changed
        const updatedFields = {};
        if (user.firstName !== firstName) updatedFields.firstName = firstName;
        if (user.lastName !== lastName) updatedFields.lastName = lastName;
        if (user.avatar !== avatar) updatedFields.avatar = avatar;
        if (user.uid !== uid) updatedFields.uid = uid;
        if (!user.verified) updatedFields.verified = true;

        if (Object.keys(updatedFields).length > 0) {
          user = await UserModel.findByIdAndUpdate(user._id, updatedFields, { new: true });
        }
      } else {
        isNewUser = true;
        // Create new user
        user = await UserModel.create({
          uid,
          email,
          firstName,
          lastName,
          avatar,
          verified: true
        });
      }

      const token = AuthController.generateToken(user);

      // Set Tokens in Cookies
      res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      res.cookie("accessToken", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      return res.status(isNewUser ? 201 : 200).json({
        success: true,
        message: isNewUser
          ? "New social login & registration successful"
          : "Login successful",
        user,
        token
      });

    } catch (error) {
      console.error("Social Register Error:", error.message);
      return res.status(500).json({
        success: false,
        message: "Error while registering social user",
        error: error.message
      });
    }
  }

  static async logout(req, res) {
    try {
      res.clearCookie("token");
      res.clearCookie("accessToken");
      res.clearCookie("refreshToken");

      return sendSuccessResponse(res, "Logged out successfully");
    } catch (error) {
      return sendErrorResponse(res, 500, "Error logging out", error.message);
    }
  }
}