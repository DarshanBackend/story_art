import mongoose from "mongoose";
import axios from "axios";
import UserModel from "../model/user.model.js";
import transporter from "../utils/Email.config.js";
import { sendBadRequestResponse, sendErrorResponse, sendNotFoundResponse, sendSuccessResponse } from "../utils/Response.utils.js";

export const updateProfileController = async (req, res) => {
    try {
        const id = req.user.id || req.user._id;
        const { firstName, lastName, email, notificationPreferences } = req.body;

        const user = await UserModel.findById(id);
        if (!user) return sendNotFoundResponse(res, "User not found!");

        let emailChanged = false;
        if (email && email !== user.email) {
            const existing = await UserModel.findOne({ email });
            if (existing && existing._id.toString() !== id.toString()) {
                return sendBadRequestResponse(res, "Email already in use by another account!");
            }
            user.email = email;
            user.emailVerified = false;
            emailChanged = true;
        }

        if (firstName !== undefined) user.firstName = firstName;
        if (lastName !== undefined) user.lastName = lastName;
        if (notificationPreferences !== undefined) {
            user.notificationPreferences = {
                ...user.notificationPreferences,
                ...notificationPreferences
            };
        }

        await user.save();

        const updatedUser = user.toObject();
        delete updatedUser.otp;
        delete updatedUser.resetOtpExpiry;
        delete updatedUser.password;

        return sendSuccessResponse(res, "Profile updated successfully!", updatedUser);
    } catch (e) {
        return sendErrorResponse(res, 500, "Error updating profile", e.message);
    }
};

export const sendEmailOtpController = async (req, res) => {
    try {
        const id = req.user.id || req.user._id;
        const email = req.body?.email || null;

        const user = await UserModel.findById(id);
        if (!user) return sendNotFoundResponse(res, "User not found!");

        const targetEmail = email || user.email;
        if (!targetEmail) {
            return sendBadRequestResponse(res, "Please provide an email address to verify.");
        }

        const existing = await UserModel.findOne({ email: targetEmail });
        if (existing && existing._id.toString() !== id.toString()) {
            return sendBadRequestResponse(res, "Email already in use by another account!");
        }

        const otp = Math.floor(1000 + Math.random() * 9000);
        const otpExpiry = new Date(Date.now() + 5 * 60 * 1000);
        user.otp = otp;
        user.resetOtpExpiry = otpExpiry;

        if (email && email !== user.email) {
            user.email = targetEmail;
            user.emailVerified = false;
        }

        await user.save();

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: targetEmail,
            subject: "Verify Your Email Address",
            html: `<p>Your email verification OTP is: <strong>${otp}</strong>.</p><p>It will expire in 5 minutes.</p>`
        };

        await transporter.sendMail(mailOptions);

        return sendSuccessResponse(res, "Email verification OTP sent successfully!");
    } catch (e) {
        console.error("sendEmailOtpController error:", e.message);
        return sendErrorResponse(res, 500, "Error sending email OTP", e.message);
    }
};

export const verifyEmailOtpController = async (req, res) => {
    try {
        const id = req.user.id || req.user._id;
        const { otp } = req.body;

        if (!otp) return sendBadRequestResponse(res, "OTP is required!");

        const user = await UserModel.findById(id);
        if (!user) return sendNotFoundResponse(res, "User not found!");

        if (!user.otp || user.otp !== Number(otp) || new Date() > user.resetOtpExpiry) {
            return sendBadRequestResponse(res, "Invalid or expired OTP!");
        }

        user.emailVerified = true;
        user.otp = null;
        user.resetOtpExpiry = null;
        await user.save();

        const updatedUser = user.toObject();
        delete updatedUser.otp;
        delete updatedUser.resetOtpExpiry;
        delete updatedUser.password;

        return sendSuccessResponse(res, "Email verified successfully!", updatedUser);
    } catch (e) {
        return sendErrorResponse(res, 500, "Error verifying email OTP", e.message);
    }
};

export const addRecentlyViewedController = async (req, res) => {
    try {
        const id = req.user?.id || req.user?._id;
        const { productId } = req.body;

        if (!productId) return sendBadRequestResponse(res, "Product ID is required!");

        if (!id) {
            return sendSuccessResponse(res, "Guest mode: Product view recorded (not saved to DB)");
        }

        const user = await UserModel.findById(id);
        if (!user) {
            return sendSuccessResponse(res, "User not found, session might be invalid");
        }

        user.recentlyViewed = user.recentlyViewed.filter(
            item => item.productId.toString() !== productId.toString()
        );

        user.recentlyViewed.unshift({ productId, viewedAt: new Date() });

        if (user.recentlyViewed.length > 20) {
            user.recentlyViewed = user.recentlyViewed.slice(0, 20);
        }

        await user.save();
        return sendSuccessResponse(res, "Product added to recently viewed", user.recentlyViewed);
    } catch (error) {
        return sendErrorResponse(res, 500, "Error adding recently viewed product", error.message);
    }
};

export const getRecentlyViewedController = async (req, res) => {
    try {
        const id = req.user?.id || req.user?._id;

        if (!id) {
            return sendSuccessResponse(res, "Guest mode: no history", []);
        }

        const user = await UserModel.findById(id).populate({
            path: "recentlyViewed.productId",
            populate: { path: "variants" }
        });

        if (!user) return sendSuccessResponse(res, "User not found", []);

        const products = user.recentlyViewed
            .filter(item => item.productId)
            .map(item => item.productId);

        return sendSuccessResponse(res, "Recently viewed products fetched successfully", products);
    } catch (error) {
        return sendErrorResponse(res, 500, "Error fetching recently viewed products", error.message);
    }
};

export const deleteAccountController = async (req, res) => {
    try {
        const id = req.user.id || req.user._id;
        const { reason } = req.body;

        if (!reason) {
            return sendBadRequestResponse(res, "Reason for deletion is required!");
        }

        const user = await UserModel.findById(id);
        if (!user) {
            return sendNotFoundResponse(res, "User not found!");
        }

        user.isUserDeleted = true;
        user.deletedAt = new Date();
        user.reasonForDeletion = reason;

        await user.save();

        res.clearCookie("token");
        res.clearCookie("accessToken");
        res.clearCookie("refreshToken");

        return sendSuccessResponse(res, "Account has been deleted successfully!");
    } catch (error) {
        console.error("deleteAccountController Error:", error.message);
        return sendErrorResponse(res, 500, "Error deleting account", error.message);
    }
};