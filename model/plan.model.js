import mongoose from "mongoose";

const PlanSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  planType: {
    type: String,
    enum: ["weekly", "monthly", "yearly"],
    required: true
  },
  price: {
    type: Number,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

const PlanModel = mongoose.model("Plan", PlanSchema);
export default PlanModel;