import mongoose from "mongoose";

const collectionTemplateSchema = new mongoose.Schema({
  collectionCategoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "collectionCategory",
    required: true
  },
  showimage: {
    type: String,
    required: true
  },
  editableimage: {
    type: String,
    required: true
  },
  jsonFile: {
    type: String,
    required: true
  },
  font: {
    type: String,
    default: null
  }
}, { timestamps: true });

const collectionTemplateModel = mongoose.model("collectionTemplate", collectionTemplateSchema);
export default collectionTemplateModel;