import mongoose from "mongoose";
import collectionCategoryModel from "../model/collectionCategory.model.js";
import { deleteFileFromS3 } from "../middleware/imageupload.js";
import {
  sendBadRequestResponse,
  sendCreatedResponse,
  sendErrorResponse,
  sendNotFoundResponse,
  sendSuccessResponse
} from "../utils/Response.utils.js";

// 1. Create Collection Category (Admin Only)
export const createCollectionCategory = async (req, res) => {
  try {
    const { collectionCategory_name, isPaid } = req.body;

    if (!collectionCategory_name || collectionCategory_name.trim() === "") {
      return sendBadRequestResponse(res, "Collection Category name is required!");
    }

    // Check if category with same name already exists  
    const categoryExist = await collectionCategoryModel.findOne({
      collectionCategory_name: collectionCategory_name.trim()
    });

    if (categoryExist) {
      return sendBadRequestResponse(res, "Collection Category with this name already exists!");
    }

    const isPaidBool = isPaid === "true" || isPaid === true;

    const newCategory = await collectionCategoryModel.create({
      collectionCategory_name: collectionCategory_name.trim(),
      isPaid: isPaidBool
    });

    return sendCreatedResponse(res, "Collection Category created successfully!", newCategory);
  } catch (error) {
    console.error("createCollectionCategory Error:", error.message);
    return sendErrorResponse(res, 500, "Error creating collection category", error.message);
  }
};

// 2. Get All Highlight Categories
export const getAllCollectionCategories = async (req, res) => {
  try {
    const categories = await collectionCategoryModel.find();

    if (categories.length === 0) {
      return sendNotFoundResponse(res, "Collection Categories not found!");
    }

    return sendSuccessResponse(res, "Collection Categories fetched successfully!", categories);
  } catch (error) {
    console.error("getAllCollectionCategories Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching Collection categories", error.message);
  }
};

// 3. Get Collection Category by ID
export const getCollectionCategoryById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid Collection Category ID!");
    }

    const category = await collectionCategoryModel.findById(id);

    if (!category) {
      return sendNotFoundResponse(res, "Collection Category not found!");
    }

    return sendSuccessResponse(res, "Collection Category fetched successfully!", category);
  } catch (error) {
    console.error("getCollectionCategoryById Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching Collection category details", error.message);
  }
};

// 4. Update Collection Category (Admin Only)
export const updateCollectionCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { collectionCategory_name, isPaid } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid Collection Category ID!");
    }

    const category = await collectionCategoryModel.findById(id);
    if (!category) {
      return sendNotFoundResponse(res, "Collection Category not found!");
    }

    // If changing category name, check for uniqueness
    if (collectionCategory_name && collectionCategory_name.trim() !== category.collectionCategory_name) {
      const categoryExist = await collectionCategoryModel.findOne({
        collectionCategory_name: collectionCategory_name.trim(),
        _id: { $ne: id }
      });
      if (categoryExist) {
        return sendBadRequestResponse(res, "Collection Category with this name already exists!");
      }
      category.collectionCategory_name = collectionCategory_name.trim();
    }

    // Handle isPaid update
    if (isPaid !== undefined) {
      category.isPaid = isPaid === "true" || isPaid === true;
    }

    const updatedCategory = await category.save();

    return sendSuccessResponse(res, "Collection Category updated successfully!", updatedCategory);
  } catch (error) {
    console.error("updateCollectionCategory Error:", error.message);
    return sendErrorResponse(res, 500, "Error updating ollection Category", error.message);
  }
};

// 5. Delete Collection Category (Admin Only)
export const deleteCollectionCategory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid Collection Category ID!");
    }

    const category = await collectionCategoryModel.findByIdAndDelete(id);
    if (!category) {
      return sendNotFoundResponse(res, "Collection Category not found!");
    }

    return sendSuccessResponse(res, "Collection Category deleted successfully!");
  } catch (error) {
    console.error("deleteHighlightCategory Error:", error.message);
    return sendErrorResponse(res, 500, "Error deleting Collection category", error.message);
  }
};