import mongoose from "mongoose";

const wishlistHighlightStickerSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
            required: true,
        },
        highlightIconId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "HighlightIcon",
            required: true,
        }
    },
    { timestamps: true }
);

const wishlistHighlightStickerModel = mongoose.model("wishlistHighlightSticker", wishlistHighlightStickerSchema);
export default wishlistHighlightStickerModel;