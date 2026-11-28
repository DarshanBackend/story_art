import mongoose from "mongoose";
import wishlistHighlightStickerModel from "../model/wishlistHighlightSticker.model.js";
import HighlightIconModel from "../model/highlightIcon.model.js";
import {
  sendBadRequestResponse,
  sendCreatedResponse,
  sendErrorResponse,
  sendNotFoundResponse,
  sendSuccessResponse
} from "../utils/Response.utils.js";

export const toggleWishlistHighlightSticker = async (req, res) => {
  try {
    const { highlightIconId } = req.body;
    const userId = req.user.id || req.user._id;

    if (!highlightIconId || !mongoose.Types.ObjectId.isValid(highlightIconId)) {
      return sendBadRequestResponse(res, "Valid Highlight Icon ID is required!");
    }

    const icon = await HighlightIconModel.findById(highlightIconId);
    if (!icon) {
      return sendNotFoundResponse(res, "Highlight Icon not found!");
    }

    const exists = await wishlistHighlightStickerModel.findOne({
      userId,
      highlightIconId
    });

    if (exists) {
      await wishlistHighlightStickerModel.findByIdAndDelete(exists._id);
      return sendSuccessResponse(res, "Highlight Icon removed from wishlist successfully!", { isWishlisted: false });
    } else {
      const newWishlistItem = await wishlistHighlightStickerModel.create({
        userId,
        highlightIconId
      });
      return sendSuccessResponse(res, "Highlight Icon added to wishlist successfully!", { isWishlisted: true, wishlist: newWishlistItem });
    }
  } catch (error) {
    console.error("toggleWishlistHighlightSticker Error:", error.message);
    return sendErrorResponse(res, 500, "Error toggling wishlist item", error.message);
  }
};

export const getWishlistHighlightStickers = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    const wishlist = await wishlistHighlightStickerModel.find({ userId })
      .populate({
        path: "highlightIconId",
        populate: {
          path: "highlightCategoryId",
          select: "highlightCategory_name isPaid"
        }
      })
      .sort({ createdAt: -1 });

    if (wishlist.length === 0) {
      return sendNotFoundResponse(res, "Wishlist is empty!");
    }

    return sendSuccessResponse(res, "Wishlist fetched successfully!", wishlist);
  } catch (error) {
    console.error("getWishlistHighlightStickers Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching wishlist", error.message);
  }
};