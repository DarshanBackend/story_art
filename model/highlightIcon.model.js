import mongoose from "mongoose";

const HighlightIconSchema = new mongoose.Schema({
  highlightCategoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "HighlightCategory",
    required: true
  },
  iconImage: {
    type: String,
    required: true
  }
}, { timestamps: true });

const HighlightIconModel = mongoose.model("HighlightIcon", HighlightIconSchema);
export default HighlightIconModel;