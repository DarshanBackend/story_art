import mongoose from "mongoose";

const SubscriptionInfoSchema = new mongoose.Schema({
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

const SubscriptionInfoModel = mongoose.model("SubscriptionInfo", SubscriptionInfoSchema);
export default SubscriptionInfoModel;
