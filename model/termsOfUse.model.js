import mongoose from "mongoose";

const TermsOfUseSchema = new mongoose.Schema({
  description1: {
    type: String,
    required: true
  },
  description2: {
    type: String,
    required: true
  },
  description3: {
    type: String,
    required: true
  },
  sections: [
    {
      title: {
        type: String,
        required: true
      },
      description1: {
        type: String,
        required: true
      },
      description2: {
        type: String,
        required: true
      }
    }
  ]
}, { timestamps: true });

const TermsOfUseModel = mongoose.model("TermsOfUse", TermsOfUseSchema);
export default TermsOfUseModel;