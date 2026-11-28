import mongoose from "mongoose";
import HighlightCategoryModel from "../model/highlightCategory.model.js";
import HighlightIconModel from "../model/highlightIcon.model.js";
import { deleteFileFromS3 } from "../middleware/imageupload.js";
import {
  sendBadRequestResponse,
  sendCreatedResponse,
  sendErrorResponse,
  sendNotFoundResponse,
  sendSuccessResponse
} from "../utils/Response.utils.js";

// 1. Create Highlight Category (Admin Only)
export const createHighlightCategory = async (req, res) => {
  try {
    const { highlightCategory_name, isPaid } = req.body;

    if (!highlightCategory_name || highlightCategory_name.trim() === "") {
      return sendBadRequestResponse(res, "Highlight Category name is required!");
    }

    // Check if category with same name already exists
    const categoryExist = await HighlightCategoryModel.findOne({
      highlightCategory_name: highlightCategory_name.trim()
    });

    if (categoryExist) {
      return sendBadRequestResponse(res, "Highlight Category with this name already exists!");
    }

    const isPaidBool = isPaid === "true" || isPaid === true;

    const newCategory = await HighlightCategoryModel.create({
      highlightCategory_name: highlightCategory_name.trim(),
      isPaid: isPaidBool
    });

    return sendCreatedResponse(res, "Highlight Category created successfully!", newCategory);
  } catch (error) {
    console.error("createHighlightCategory Error:", error.message);
    return sendErrorResponse(res, 500, "Error creating highlight category", error.message);
  }
};

// 2. Get All Highlight Categories
export const getAllHighlightCategories = async (req, res) => {
  try {
    const categories = await HighlightCategoryModel.find();

    if (categories.length === 0) {
      return sendNotFoundResponse(res, "Highlight Categories not found!");
    }

    return sendSuccessResponse(res, "Highlight Categories fetched successfully!", categories);
  } catch (error) {
    console.error("getAllHighlightCategories Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching highlight categories", error.message);
  }
};

// 3. Get Highlight Category by ID
export const getHighlightCategoryById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid Highlight Category ID!");
    }

    const category = await HighlightCategoryModel.findById(id);

    if (!category) {
      return sendNotFoundResponse(res, "Highlight Category not found!");
    }

    return sendSuccessResponse(res, "Highlight Category fetched successfully!", category);
  } catch (error) {
    console.error("getHighlightCategoryById Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching highlight category details", error.message);
  }
};

// 4. Update Highlight Category (Admin Only)
export const updateHighlightCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { highlightCategory_name, isPaid } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid Highlight Category ID!");
    }

    const category = await HighlightCategoryModel.findById(id);
    if (!category) {
      return sendNotFoundResponse(res, "Highlight Category not found!");
    }

    // If changing category name, check for uniqueness
    if (highlightCategory_name && highlightCategory_name.trim() !== category.highlightCategory_name) {
      const categoryExist = await HighlightCategoryModel.findOne({
        highlightCategory_name: highlightCategory_name.trim(),
        _id: { $ne: id }
      });
      if (categoryExist) {
        return sendBadRequestResponse(res, "Highlight Category with this name already exists!");
      }
      category.highlightCategory_name = highlightCategory_name.trim();
    }

    // Handle isPaid update
    if (isPaid !== undefined) {
      category.isPaid = isPaid === "true" || isPaid === true;
    }

    const updatedCategory = await category.save();

    return sendSuccessResponse(res, "Highlight Category updated successfully!", updatedCategory);
  } catch (error) {
    console.error("updateHighlightCategory Error:", error.message);
    return sendErrorResponse(res, 500, "Error updating highlight category", error.message);
  }
};

// 5. Delete Highlight Category (Admin Only)
export const deleteHighlightCategory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid Highlight Category ID!");
    }

    const category = await HighlightCategoryModel.findById(id);
    if (!category) {
      return sendNotFoundResponse(res, "Highlight Category not found!");
    }

    const relatedIcons = await HighlightIconModel.find({ highlightCategoryId: id });
    for (const icon of relatedIcons) {
      if (icon.iconImage && icon.iconImage.includes("amazonaws.com")) {
        await deleteFileFromS3(icon.iconImage);
      }
    }

    await HighlightIconModel.deleteMany({ highlightCategoryId: id });

    await HighlightCategoryModel.findByIdAndDelete(id);

    return sendSuccessResponse(res, "Highlight Category and all associated icons deleted successfully!");
  } catch (error) {
    console.error("deleteHighlightCategory Error:", error.message);
    return sendErrorResponse(res, 500, "Error deleting highlight category", error.message);
  }
};
