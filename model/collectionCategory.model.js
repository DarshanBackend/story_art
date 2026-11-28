import mongoose from "mongoose";

const collectionCategorySchema = new mongoose.Schema({
  collectionCategory_name: {
    type: String,
    required: true,
    trim: true
  },
  isPaid: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

const collectionCategoryModel = mongoose.model("collectionCategory", collectionCategorySchema);
export default collectionCategoryModel;