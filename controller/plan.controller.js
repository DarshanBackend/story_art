import mongoose from "mongoose";
import PlanModel from "../model/plan.model.js";
import {
  sendBadRequestResponse,
  sendCreatedResponse,
  sendErrorResponse,
  sendNotFoundResponse,
  sendSuccessResponse
} from "../utils/Response.utils.js";

// 1. Create a Plan (Admin Only)
export const createPlan = async (req, res) => {
  try {
    const { name, planType, price } = req.body;

    if (!name || name.trim() === "") {
      return sendBadRequestResponse(res, "Plan name is required!");
    }

    if (!planType || !["weekly", "monthly", "yearly"].includes(planType)) {
      return sendBadRequestResponse(res, "Plan type must be weekly, monthly, or yearly!");
    }

    if (price === undefined || typeof price !== "number") {
      return sendBadRequestResponse(res, "Price must be a valid number!");
    }

    const planExist = await PlanModel.findOne({
      name,
      planType,
      price
    });

    if (planExist && planExist.planType == "weekly" || planExist.planType == "monthly" || planExist.planType == "yearly") {
      return sendBadRequestResponse(res, "Plan already exists!")
    }

    const newPlan = await PlanModel.create({
      name,
      planType,
      price
    });

    return sendCreatedResponse(res, "Plan created successfully!", newPlan);
  } catch (error) {
    console.error("createPlan Error:", error.message);
    return sendErrorResponse(res, 500, "Error creating plan", error.message);
  }
};

// 2. Get All Active Plans
export const getAllPlans = async (req, res) => {
  try {
    const plans = await PlanModel.find({ isActive: true }).sort({ price: 1 });

    if (plans.length === 0) {
      return sendNotFoundResponse(res, "Plans not found!");
    }

    return sendSuccessResponse(res, "Plans fetched successfully!", plans);
  } catch (error) {
    console.error("getAllPlans Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching plans", error.message);
  }
};

// 3. Get Plan by ID
export const getPlanById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid Plan ID!");
    }

    const plan = await PlanModel.findById(id);

    if (!plan) {
      return sendNotFoundResponse(res, "Plan not found!");
    }

    return sendSuccessResponse(res, "Plan fetched successfully!", plan);
  } catch (error) {
    console.error("getPlanById Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching plan details", error.message);
  }
};

// 4. Update a Plan (Admin Only)
export const updatePlan = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, planType, price, isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid Plan ID!");
    }

    const plan = await PlanModel.findById(id);
    if (!plan) {
      return sendNotFoundResponse(res, "Plan not found!");
    }

    if (planType && !["weekly", "monthly", "yearly"].includes(planType)) {
      return sendBadRequestResponse(res, "Plan type must be weekly, monthly, or yearly!");
    }

    const updated = await PlanModel.findByIdAndUpdate(
      id,
      { name, planType, price, isActive },
      { new: true, runValidators: true }
    );

    return sendSuccessResponse(res, "Plan updated successfully!", updated);
  } catch (error) {
    console.error("updatePlan Error:", error.message);
    return sendErrorResponse(res, 500, "Error updating plan", error.message);
  }
};

// 5. Delete a Plan (Admin Only)
export const deletePlan = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendBadRequestResponse(res, "Invalid Plan ID!");
    }

    const plan = await PlanModel.findById(id);
    if (!plan) {
      return sendNotFoundResponse(res, "Plan not found!");
    }

    await PlanModel.findByIdAndDelete(id);

    return sendSuccessResponse(res, "Plan deleted successfully!");
  } catch (error) {
    console.error("deletePlan Error:", error.message);
    return sendErrorResponse(res, 500, "Error deleting plan", error.message);
  }
};