import mongoose from "mongoose";
import TermsOfUseModel from "../model/termsOfUse.model.js";
import {
  sendBadRequestResponse,
  sendCreatedResponse,
  sendErrorResponse,
  sendNotFoundResponse,
  sendSuccessResponse
} from "../utils/Response.utils.js";

export const createTermsOfUse = async (req, res) => {
  try {
    const { description1, description2, description3, sections } = req.body;

    if (!description1 || !description2 || !description3) {
      return sendBadRequestResponse(res, "Description is required!");
    }

    const newPolicy = await TermsOfUseModel.create({
      description1,
      description2,
      description3,
      sections: sections || []
    });

    return sendCreatedResponse(res, "Terms of Use created successfully!", newPolicy);
  } catch (error) {
    console.error("createTermsOfUse Error:", error.message);
    return sendErrorResponse(res, 500, "Error creating Terms of Use", error.message);
  }
};

export const getAllTermsOfUse = async (req, res) => {
  try {
    const data = await TermsOfUseModel.find();

    if (data.length === 0) {
      return sendNotFoundResponse(res, "Terms of Use records not found!");
    }

    return sendSuccessResponse(res, "Terms of Use records fetched successfully!", data);
  } catch (error) {
    console.error("getAllTermsOfUse Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching Terms of Use records", error.message);
  }
};


export const getTermsOfUseById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid TermsOfUseId!");
    }

    const data = await TermsOfUseModel.findById(id);

    if (!data) {
      return sendNotFoundResponse(res, "Terms of Use record not found!");
    }

    return sendSuccessResponse(res, "Terms of Use record fetched successfully!", data);
  } catch (error) {
    console.error("getTermsOfUseById Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching Terms of Use record", error.message);
  }
};

export const updateTermsOfUse = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid TermsOfUseId!");
    }

    const { description1, description2, description3, sections } = req.body;

    const data = await TermsOfUseModel.findById(id);
    if (!data) {
      return sendNotFoundResponse(res, "Terms of Use record not found!");
    }

    const updated = await TermsOfUseModel.findByIdAndUpdate(
      id,
      { description1, description2, description3, sections },
      { new: true, runValidators: true }
    );

    return sendSuccessResponse(res, "Terms of Use record updated successfully!", updated);
  } catch (error) {
    console.error("updateTermsOfUse Error:", error.message);
    return sendErrorResponse(res, 500, "Error updating Terms of Use record", error.message);
  }
};

export const deleteTermsOfUse = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid TermsOfUseId!");
    }

    const data = await TermsOfUseModel.findById(id);

    if (!data) {
      return sendNotFoundResponse(res, "Terms of Use record not found!");
    }

    await TermsOfUseModel.findByIdAndDelete(id);

    return sendSuccessResponse(res, "Terms of Use record deleted successfully!");
  } catch (error) {
    console.error("deleteTermsOfUse Error:", error.message);
    return sendErrorResponse(res, 500, "Error deleting Terms of Use record", error.message);
  }
};
