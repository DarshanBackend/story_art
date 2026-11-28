import mongoose from "mongoose";
import HighlightIconModel from "../model/highlightIcon.model.js";
import HighlightCategoryModel from "../model/highlightCategory.model.js";
import { uploadFile, deleteFileFromS3 } from "../middleware/imageupload.js";
import {
  sendBadRequestResponse,
  sendCreatedResponse,
  sendErrorResponse,
  sendNotFoundResponse,
  sendSuccessResponse
} from "../utils/Response.utils.js";

// 1. Create Highlight Icon (Admin Only)
export const createHighlightIcon = async (req, res) => {
  try {
    const { highlightCategoryId, iconImage } = req.body;

    if (!highlightCategoryId || !mongoose.Types.ObjectId.isValid(highlightCategoryId)) {
      return sendBadRequestResponse(res, "Valid Highlight Category ID is required!");
    }

    // Check if category exists
    const category = await HighlightCategoryModel.findById(highlightCategoryId);
    if (!category) {
      return sendNotFoundResponse(res, "Highlight Category not found!");
    }

    let imageUrl = "";
    if (req.file) {
      const s3Result = await uploadFile(req.file, "highlight_icons");
      imageUrl = s3Result.url;
    } else if (iconImage && iconImage.trim() !== "") {
      imageUrl = iconImage.trim();
    } else {
      return sendBadRequestResponse(res, "Icon image is required!");
    }

    const newIcon = await HighlightIconModel.create({
      highlightCategoryId,
      iconImage: imageUrl
    });

    return sendCreatedResponse(res, "Highlight Icon created successfully!", newIcon);
  } catch (error) {
    console.error("createHighlightIcon Error:", error.message);
    return sendErrorResponse(res, 500, "Error creating highlight icon", error.message);
  }
};

export const getAllHighlightIcons = async (req, res) => {
  try {
    const icons = await HighlightIconModel.find().sort({ createdAt: -1 });

    if (icons.length === 0) {
      return sendNotFoundResponse(res, "Highlight Icons not found!");
    }

    return sendSuccessResponse(res, "Highlight Icons fetched successfully!", {
      totalHighlightIcon: `${icons.length}`,
      icons
    });
  } catch (error) {
    console.error("getAllHighlightIcons Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching highlight icons", error.message);
  }
};

// 2. Get Highlight Icons by Category ID
export const getIconsByhighlightCategoryId = async (req, res) => {
  try {
    const { highlightCategoryId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(highlightCategoryId)) {
      return sendBadRequestResponse(res, "Invalid Highlight Category ID!");
    }

    const icons = await HighlightIconModel.find({ highlightCategoryId }).sort({ createdAt: -1 });

    if (icons.length === 0) {
      return sendNotFoundResponse(res, "Highlight Icons not found for this highlight category!");
    }

    return sendSuccessResponse(res, "Highlight Icons fetched successfully!", {
      totalIcon: `${icons.length} Templates`,
      icons
    });
  } catch (error) {
    console.error("getIconsByhighlightCategoryId Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching highlight icons", error.message);
  }
};

// 3. Get Highlight Icon by ID
export const getHighlightIconById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid Highlight Icon ID!");
    }

    const icon = await HighlightIconModel.findById(id).populate("highlightCategoryId", "highlightCategory_name isPaid");

    if (!icon) {
      return sendNotFoundResponse(res, "Highlight Icon not found!");
    }

    return sendSuccessResponse(res, "Highlight Icon fetched successfully!", icon);
  } catch (error) {
    console.error("getHighlightIconById Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching highlight icon details", error.message);
  }
};

// 4. Delete Highlight Icon (Admin Only)
export const deleteHighlightIcon = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid Highlight Icon ID!");
    }

    const icon = await HighlightIconModel.findById(id);
    if (!icon) {
      return sendNotFoundResponse(res, "Highlight Icon not found!");
    }

    // Delete image from S3 if it exists and matches S3 bucket URL format
    if (icon.iconImage && icon.iconImage.includes("amazonaws.com")) {
      await deleteFileFromS3(icon.iconImage);
    }

    await HighlightIconModel.findByIdAndDelete(id);

    return sendSuccessResponse(res, "Highlight Icon deleted successfully!");
  } catch (error) {
    console.error("deleteHighlightIcon Error:", error.message);
    return sendErrorResponse(res, 500, "Error deleting highlight icon", error.message);
  }
};

// 5. Update Highlight Icon (Admin Only)
export const updateHighlightIcon = async (req, res) => {
  try {
    const { id } = req.params;
    const { highlightCategoryId, iconImage } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid Highlight Icon ID!");
    }

    const icon = await HighlightIconModel.findById(id);
    if (!icon) {
      return sendNotFoundResponse(res, "Highlight Icon not found!");
    }

    if (highlightCategoryId) {
      if (!mongoose.Types.ObjectId.isValid(highlightCategoryId)) {
        return sendBadRequestResponse(res, "Invalid Highlight Category ID!");
      }
      const category = await HighlightCategoryModel.findById(highlightCategoryId);
      if (!category) {
        return sendNotFoundResponse(res, "Highlight Category not found!");
      }
      icon.highlightCategoryId = highlightCategoryId;
    }

    // Handle image update
    if (req.file) {
      // Delete old S3 file if it exists and matches S3 bucket URL format
      if (icon.iconImage && icon.iconImage.includes("amazonaws.com")) {
        await deleteFileFromS3(icon.iconImage);
      }
      const s3Result = await uploadFile(req.file, "highlight_icons");
      icon.iconImage = s3Result.url;
    } else if (iconImage && iconImage.trim() !== "") {
      if (icon.iconImage && icon.iconImage.includes("amazonaws.com") && icon.iconImage !== iconImage.trim()) {
        await deleteFileFromS3(icon.iconImage);
      }
      icon.iconImage = iconImage.trim();
    }

    const updatedIcon = await icon.save();

    return sendSuccessResponse(res, "Highlight Icon updated successfully!", updatedIcon);
  } catch (error) {
    console.error("updateHighlightIcon Error:", error.message);
    return sendErrorResponse(res, 500, "Error updating highlight icon", error.message);
  }
};