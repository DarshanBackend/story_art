import mongoose from "mongoose";
import PrivacyPolicyModel from "../model/privacyPolicy.model.js";
import {
  sendBadRequestResponse,
  sendCreatedResponse,
  sendErrorResponse,
  sendNotFoundResponse,
  sendSuccessResponse
} from "../utils/Response.utils.js";

export const createPrivacyPolicy = async (req, res) => {
  try {
    const { description, sections } = req.body;

    if (!description) {
      return sendBadRequestResponse(res, "Description is required!");
    }

    const newPolicy = await PrivacyPolicyModel.create({
      description,
      sections: sections || []
    });

    return sendCreatedResponse(res, "Privacy Policy created successfully!", newPolicy);
  } catch (error) {
    console.error("createPrivacyPolicy Error:", error.message);
    return sendErrorResponse(res, 500, "Error creating privacy policy", error.message);
  }
};

export const getAllPrivacyPolicy = async (req, res) => {
  try {
    const data = await PrivacyPolicyModel.find();

    if (data.length === 0) {
      return sendNotFoundResponse(res, "Privacy Policy records not found!");
    }

    return sendSuccessResponse(res, "Privacy Policy records fetched successfully!", data);
  } catch (error) {
    console.error("getAllPrivacyPolicy Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching privacy policy records", error.message);
  }
};

export const getPrivacyPolicyById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid PrivacyPolicyId!");
    }

    const data = await PrivacyPolicyModel.findById(id);

    if (!data) {
      return sendNotFoundResponse(res, "Privacy Policy record not found!");
    }

    return sendSuccessResponse(res, "Privacy Policy record fetched successfully!", data);
  } catch (error) {
    console.error("getPrivacyPolicyById Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching privacy policy record", error.message);
  }
};

export const updatePrivacyPolicy = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid PrivacyPolicyId!");
    }

    const { description, sections } = req.body;

    const data = await PrivacyPolicyModel.findById(id);
    if (!data) {
      return sendNotFoundResponse(res, "Privacy Policy record not found!");
    }

    const updated = await PrivacyPolicyModel.findByIdAndUpdate(
      id,
      { description, sections },
      { new: true, runValidators: true }
    );

    return sendSuccessResponse(res, "Privacy Policy record updated successfully!", updated);
  } catch (error) {
    console.error("updatePrivacyPolicy Error:", error.message);
    return sendErrorResponse(res, 500, "Error updating privacy policy record", error.message);
  }
};

export const deletePrivacyPolicy = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid PrivacyPolicyId!");
    }

    const data = await PrivacyPolicyModel.findById(id);

    if (!data) {
      return sendNotFoundResponse(res, "Privacy Policy record not found!");
    }

    await PrivacyPolicyModel.findByIdAndDelete(id);

    return sendSuccessResponse(res, "Privacy Policy record deleted successfully!");
  } catch (error) {
    console.error("deletePrivacyPolicy Error:", error.message);
    return sendErrorResponse(res, 500, "Error deleting privacy policy record", error.message);
  }
};
