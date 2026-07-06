import mongoose from "mongoose";
import FeedbackModel from "../model/feedback.model.js";
import {
  sendBadRequestResponse,
  sendCreatedResponse,
  sendErrorResponse,
  sendNotFoundResponse,
  sendSuccessResponse
} from "../utils/Response.utils.js";

export const createFeedback = async (req, res) => {
  try {
    const { rating, message } = req.body;
    const userId = req.user._id;

    if (rating === undefined || rating < 1 || rating > 5) {
      return sendBadRequestResponse(res, "Rating is required and must be between 1 and 5!");
    }

    if (!message) {
      return sendBadRequestResponse(res, "Message is required!");
    }

    const newFeedback = await FeedbackModel.create({
      user: userId,
      rating: Number(rating),
      message
    });

    const populated = await newFeedback.populate("user", "firstName lastName email avatar");

    return sendCreatedResponse(res, "Feedback submitted successfully!", populated);
  } catch (error) {
    console.error("createFeedback Error:", error.message);
    return sendErrorResponse(res, 500, "Error submitting feedback", error.message);
  }
};

export const getAllFeedback = async (req, res) => {
  try {
    const data = await FeedbackModel.find()
      .populate("user", "firstName lastName email avatar")
      .sort({ createdAt: -1 });

    if (data.length === 0) {
      return sendNotFoundResponse(res, "Feedback records not found!");
    }

    return sendSuccessResponse(res, "Feedback records fetched successfully!", data);
  } catch (error) {
    console.error("getAllFeedback Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching feedback records", error.message);
  }
};

export const getFeedbackById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid FeedbackId!");
    }

    const data = await FeedbackModel.findById(id).populate("user", "firstName lastName email avatar");

    if (!data) {
      return sendNotFoundResponse(res, "Feedback record not found!");
    }

    return sendSuccessResponse(res, "Feedback record fetched successfully!", data);
  } catch (error) {
    console.error("getFeedbackById Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching feedback record", error.message);
  }
};

export const updateFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, message } = req.body;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid FeedbackId!");
    }

    const feedback = await FeedbackModel.findById(id);
    if (!feedback) {
      return sendNotFoundResponse(res, "Feedback record not found!");
    }

    if (feedback.user.toString() !== userId.toString() && req.user.role !== "admin") {
      return sendBadRequestResponse(res, "You are not authorized to update this feedback!");
    }

    const updatedFields = {};
    if (rating !== undefined) {
      if (rating < 1 || rating > 5) {
        return sendBadRequestResponse(res, "Rating must be between 1 and 5!");
      }
      updatedFields.rating = Number(rating);
    }
    if (message !== undefined) {
      updatedFields.message = message;
    }

    const updated = await FeedbackModel.findByIdAndUpdate(
      id,
      updatedFields,
      { new: true, runValidators: true }
    ).populate("user", "firstName lastName email avatar");

    return sendSuccessResponse(res, "Feedback record updated successfully!", updated);
  } catch (error) {
    console.error("updateFeedback Error:", error.message);
    return sendErrorResponse(res, 500, "Error updating feedback record", error.message);
  }
};

export const deleteFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid FeedbackId!");
    }

    const feedback = await FeedbackModel.findById(id);
    if (!feedback) {
      return sendNotFoundResponse(res, "Feedback record not found!");
    }

    if (feedback.user.toString() !== userId.toString() && req.user.role !== "admin") {
      return sendBadRequestResponse(res, "You are not authorized to delete this feedback!");
    }

    await FeedbackModel.findByIdAndDelete(id);

    return sendSuccessResponse(res, "Feedback record deleted successfully!");
  } catch (error) {
    console.error("deleteFeedback Error:", error.message);
    return sendErrorResponse(res, 500, "Error deleting feedback record", error.message);
  }
};
