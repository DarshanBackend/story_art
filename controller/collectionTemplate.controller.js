import mongoose from "mongoose";
import collectionTemplateModel from "../model/collectionTemplate.model.js";
import collectionCategoryModel from "../model/collectionCategory.model.js";
import { uploadFile, deleteFileFromS3 } from "../middleware/imageupload.js";
import {
  sendBadRequestResponse,
  sendCreatedResponse,
  sendErrorResponse,
  sendNotFoundResponse,
  sendSuccessResponse
} from "../utils/Response.utils.js";

// Helper to delete an S3 file safely
const cleanS3File = async (url) => {
  if (url && url.includes("amazonaws.com")) {
    await deleteFileFromS3(url);
  }
};

// 1. Create Collection Template (Admin Only)
export const createCollectionTemplate = async (req, res) => {
  try {
    const { collectionCategoryId, showimage, editableimage, jsonFile, font } = req.body;

    if (!collectionCategoryId || !mongoose.Types.ObjectId.isValid(collectionCategoryId)) {
      return sendBadRequestResponse(res, "Valid Collection Category ID is required!");
    }

    // Verify category exists
    const category = await collectionCategoryModel.findById(collectionCategoryId);
    if (!category) {
      return sendNotFoundResponse(res, "Collection Category not found!");
    }

    // Process files and fallback to body strings
    let showimageUrl = "";
    if (req.files && req.files.showimage && req.files.showimage[0]) {
      const uploadRes = await uploadFile(req.files.showimage[0], "collection_templates/showimage");
      showimageUrl = uploadRes.url;
    } else if (showimage && showimage.trim() !== "") {
      showimageUrl = showimage.trim();
    } else {
      return sendBadRequestResponse(res, "Show image is required!");
    }

    let editableimageUrl = "";
    if (req.files && req.files.editableimage && req.files.editableimage[0]) {
      const uploadRes = await uploadFile(req.files.editableimage[0], "collection_templates/editableimage");
      editableimageUrl = uploadRes.url;
    } else if (editableimage && editableimage.trim() !== "") {
      editableimageUrl = editableimage.trim();
    } else {
      return sendBadRequestResponse(res, "Editable image is required!");
    }

    let jsonFileUrl = "";
    if (req.files && req.files.jsonFile && req.files.jsonFile[0]) {
      const uploadRes = await uploadFile(req.files.jsonFile[0], "collection_templates/json");
      jsonFileUrl = uploadRes.url;
    } else if (jsonFile && jsonFile.trim() !== "") {
      jsonFileUrl = jsonFile.trim();
    } else {
      return sendBadRequestResponse(res, "JSON file is required!");
    }

    let fontVal = "";
    if (req.files && req.files.fontFile && req.files.fontFile[0]) {
      const uploadRes = await uploadFile(req.files.fontFile[0], "collection_templates/fonts");
      fontVal = uploadRes.url;
    } else if (font && font.trim() !== "") {
      fontVal = font.trim();
    }

    const newTemplate = await collectionTemplateModel.create({
      collectionCategoryId,
      showimage: showimageUrl,
      editableimage: editableimageUrl,
      jsonFile: jsonFileUrl,
      font: fontVal || null
    });

    return sendCreatedResponse(res, "Collection Template created successfully!", newTemplate);
  } catch (error) {
    console.error("createCollectionTemplate Error:", error.message);
    return sendErrorResponse(res, 500, "Error creating collection template", error.message);
  }
};

// 2. Get All Collection Templates
export const getAllCollectionTemplates = async (req, res) => {
  try {
    const templates = await collectionTemplateModel.find()
      .populate("collectionCategoryId", "collectionCategory_name isPaid")
      .sort({ createdAt: -1 });

    if (templates.length === 0) {
      return sendNotFoundResponse(res, "Collection Templates not found!");
    }

    return sendSuccessResponse(res, "Collection Templates fetched successfully!", {
      totalTemplates: templates.length,
      templates
    });
  } catch (error) {
    console.error("getAllCollectionTemplates Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching collection templates", error.message);
  }
};

// 3. Get Collection Templates by Category ID
export const getTemplatesByCollectionCategoryId = async (req, res) => {
  try {
    const { collectionCategoryId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(collectionCategoryId)) {
      return sendBadRequestResponse(res, "Invalid Collection Category ID!");
    }

    const templates = await collectionTemplateModel.find({ collectionCategoryId })
      .populate("collectionCategoryId", "collectionCategory_name isPaid")
      .sort({ createdAt: -1 });

    if (templates.length === 0) {
      return sendNotFoundResponse(res, "Collection Templates not found for this category!");
    }

    return sendSuccessResponse(res, "Collection Templates fetched successfully!", {
      totalTemplates: templates.length,
      templates
    });
  } catch (error) {
    console.error("getTemplatesByCollectionCategoryId Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching collection templates", error.message);
  }
};

// 4. Get Collection Template by ID
export const getCollectionTemplateById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid Template ID!");
    }

    const template = await collectionTemplateModel.findById(id)
      .populate("collectionCategoryId", "collectionCategory_name isPaid");

    if (!template) {
      return sendNotFoundResponse(res, "Collection Template not found!");
    }

    return sendSuccessResponse(res, "Collection Template fetched successfully!", template);
  } catch (error) {
    console.error("getCollectionTemplateById Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching collection template details", error.message);
  }
};

// 5. Update Collection Template (Admin Only)
export const updateCollectionTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const { collectionCategoryId, showimage, editableimage, jsonFile, font } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid Template ID!");
    }

    const template = await collectionTemplateModel.findById(id);
    if (!template) {
      return sendNotFoundResponse(res, "Collection Template not found!");
    }

    if (collectionCategoryId) {
      if (!mongoose.Types.ObjectId.isValid(collectionCategoryId)) {
        return sendBadRequestResponse(res, "Invalid Collection Category ID!");
      }
      const category = await collectionCategoryModel.findById(collectionCategoryId);
      if (!category) {
        return sendNotFoundResponse(res, "Collection Category not found!");
      }
      template.collectionCategoryId = collectionCategoryId;
    }

    // Process file updates and delete previous S3 files if new ones are uploaded/supplied
    if (req.files && req.files.showimage && req.files.showimage[0]) {
      await cleanS3File(template.showimage);
      const uploadRes = await uploadFile(req.files.showimage[0], "collection_templates/showimage");
      template.showimage = uploadRes.url;
    } else if (showimage && showimage.trim() !== "") {
      if (template.showimage !== showimage.trim()) {
        await cleanS3File(template.showimage);
      }
      template.showimage = showimage.trim();
    }

    if (req.files && req.files.editableimage && req.files.editableimage[0]) {
      await cleanS3File(template.editableimage);
      const uploadRes = await uploadFile(req.files.editableimage[0], "collection_templates/editableimage");
      template.editableimage = uploadRes.url;
    } else if (editableimage && editableimage.trim() !== "") {
      if (template.editableimage !== editableimage.trim()) {
        await cleanS3File(template.editableimage);
      }
      template.editableimage = editableimage.trim();
    }

    if (req.files && req.files.jsonFile && req.files.jsonFile[0]) {
      await cleanS3File(template.jsonFile);
      const uploadRes = await uploadFile(req.files.jsonFile[0], "collection_templates/json");
      template.jsonFile = uploadRes.url;
    } else if (jsonFile && jsonFile.trim() !== "") {
      if (template.jsonFile !== jsonFile.trim()) {
        await cleanS3File(template.jsonFile);
      }
      template.jsonFile = jsonFile.trim();
    }

    if (req.files && req.files.fontFile && req.files.fontFile[0]) {
      await cleanS3File(template.font);
      const uploadRes = await uploadFile(req.files.fontFile[0], "collection_templates/fonts");
      template.font = uploadRes.url;
    } else if (font !== undefined) {
      if (font.trim() !== "" && template.font !== font.trim()) {
        await cleanS3File(template.font);
      }
      template.font = font.trim() === "" ? null : font.trim();
    }

    const updatedTemplate = await template.save();

    return sendSuccessResponse(res, "Collection Template updated successfully!", updatedTemplate);
  } catch (error) {
    console.error("updateCollectionTemplate Error:", error.message);
    return sendErrorResponse(res, 500, "Error updating collection template", error.message);
  }
};

// 6. Delete Collection Template (Admin Only)
export const deleteCollectionTemplate = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid Template ID!");
    }

    const template = await collectionTemplateModel.findById(id);
    if (!template) {
      return sendNotFoundResponse(res, "Collection Template not found!");
    }

    // Delete S3 files
    await cleanS3File(template.showimage);
    await cleanS3File(template.editableimage);
    await cleanS3File(template.jsonFile);
    await cleanS3File(template.font);

    await collectionTemplateModel.findByIdAndDelete(id);

    return sendSuccessResponse(res, "Collection Template and all related S3 assets deleted successfully!");
  } catch (error) {
    console.error("deleteCollectionTemplate Error:", error.message);
    return sendErrorResponse(res, 500, "Error deleting collection template", error.message);
  }
};