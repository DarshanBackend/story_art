import mongoose from "mongoose";
import SubscriptionInfoModel from "../model/subscriptionInfo.model.js";
import {
  sendBadRequestResponse,
  sendCreatedResponse,
  sendErrorResponse,
  sendNotFoundResponse,
  sendSuccessResponse
} from "../utils/Response.utils.js";

export const createSubscriptionInfo = async (req, res) => {
  try {
    const { description, sections } = req.body;

    if (!description) {
      return sendBadRequestResponse(res, "Description is required!");
    }

    const newInfo = await SubscriptionInfoModel.create({
      description,
      sections: sections || []
    });

    return sendCreatedResponse(res, "Subscription Info created successfully!", newInfo);
  } catch (error) {
    console.error("createSubscriptionInfo Error:", error.message);
    return sendErrorResponse(res, 500, "Error creating subscription info", error.message);
  }
};

export const getAllSubscriptionInfo = async (req, res) => {
  try {
    const data = await SubscriptionInfoModel.find();

    if (data.length === 0) {
      return sendNotFoundResponse(res, "Subscription Info records not found!");
    }

    return sendSuccessResponse(res, "Subscription Info records fetched successfully!", data);
  } catch (error) {
    console.error("getAllSubscriptionInfo Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching subscription info records", error.message);
  }
};

export const getSubscriptionInfoById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid SubcriptionId!");
    }

    const data = await SubscriptionInfoModel.findById(id);

    if (!data) {
      return sendNotFoundResponse(res, "Subscription Info record not found!");
    }

    return sendSuccessResponse(res, "Subscription Info record fetched successfully!", data);
  } catch (error) {
    console.error("getSubscriptionInfoById Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching subscription info record", error.message);
  }
};

export const updateSubscriptionInfo = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid SubcriptionId!");
    }

    const { description, sections } = req.body;

    const data = await SubscriptionInfoModel.findById(id);
    if (!data) {
      return sendNotFoundResponse(res, "Subscription Info record not found!");
    }

    const updated = await SubscriptionInfoModel.findByIdAndUpdate(
      id,
      { description, sections },
      { new: true, runValidators: true }
    );

    return sendSuccessResponse(res, "Subscription Info record updated successfully!", updated);
  } catch (error) {
    console.error("updateSubscriptionInfo Error:", error.message);
    return sendErrorResponse(res, 500, "Error updating subscription info record", error.message);
  }
};

export const deleteSubscriptionInfo = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid SubcriptionId!");
    }

    const data = await SubscriptionInfoModel.findById(id);

    if (!data) {
      return sendNotFoundResponse(res, "Subscription Info record not found!");
    }

    await SubscriptionInfoModel.findByIdAndDelete(id);

    return sendSuccessResponse(res, "Subscription Info record deleted successfully!");
  } catch (error) {
    console.error("deleteSubscriptionInfo Error:", error.message);
    return sendErrorResponse(res, 500, "Error deleting subscription info record", error.message);
  }
};
