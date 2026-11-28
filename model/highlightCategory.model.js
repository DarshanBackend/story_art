import mongoose from "mongoose";

const HighlightCategorySchema = new mongoose.Schema({
  highlightCategory_name: {
    type: String,
    required: true,
    trim: true
  },
  isPaid: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

const HighlightCategoryModel = mongoose.model("HighlightCategory", HighlightCategorySchema);
export default HighlightCategoryModel;