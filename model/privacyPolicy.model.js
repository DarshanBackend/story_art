import mongoose from "mongoose";

const PrivacyPolicySchema = new mongoose.Schema({
  description: {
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

const PrivacyPolicyModel = mongoose.model("PrivacyPolicy", PrivacyPolicySchema);
export default PrivacyPolicyModel;
