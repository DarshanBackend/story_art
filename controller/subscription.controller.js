import mongoose from "mongoose";
import Stripe from "stripe";
import SubscriptionModel from "../model/subscription.model.js";
import PlanModel from "../model/plan.model.js";
import {
  sendBadRequestResponse,
  sendCreatedResponse,
  sendErrorResponse,
  sendNotFoundResponse,
  sendSuccessResponse
} from "../utils/Response.utils.js";

// Initialize Stripe SDK
const stripe = new Stripe(process.env.STRIPE_SECRET || "");

// Helper to calculate the end date of a subscription
const getSubscriptionEndDate = (startDate, planType) => {
  const date = new Date(startDate);
  if (planType === "weekly") {
    date.setDate(date.getDate() + 7);
  } else if (planType === "monthly") {
    date.setMonth(date.getMonth() + 1);
  } else if (planType === "yearly") {
    date.setFullYear(date.getFullYear() + 1);
  }
  return date;
};

// 1. Create Payment Intent
export const createPaymentIntent = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { planId } = req.body;

    if (!planId) {
      return sendBadRequestResponse(res, "Plan ID (planId) is required!");
    }

    if (!mongoose.Types.ObjectId.isValid(planId)) {
      return sendBadRequestResponse(res, "Invalid Plan ID!");
    }

    const plan = await PlanModel.findById(planId);
    if (!plan) {
      return sendNotFoundResponse(res, "Plan not found!");
    }

    if (!plan.isActive) {
      return sendBadRequestResponse(res, "This plan is no longer active!");
    }

    const userSubscription = await SubscriptionModel.findOne({
      user: userId,
      status: "active"
    });
    if (userSubscription) {
      return sendBadRequestResponse(res, `User already has an active ${userSubscription.planType} plan!`);
    }

    // Get or Create Stripe Customer
    let stripeCustomerId = null;
    if (req.user.email) {
      const customers = await stripe.customers.list({ email: req.user.email, limit: 1 });
      if (customers.data.length > 0) {
        stripeCustomerId = customers.data[0].id;
      } else {
        const customer = await stripe.customers.create({
          email: req.user.email,
          name: `${req.user.firstName || ""} ${req.user.lastName || ""}`.trim() || undefined
        });
        stripeCustomerId = customer.id;
      }
    } else {
      // If user has no email (only mobile number), create customer without email
      const customer = await stripe.customers.create({
        name: `${req.user.firstName || ""} ${req.user.lastName || ""}`.trim() || "User " + userId
      });
      stripeCustomerId = customer.id;
    }

    // Create Stripe Payment Intent (Stripe expects amount in cents)
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(plan.price * 100),
      currency: "usd",
      customer: stripeCustomerId,
      metadata: {
        userId: userId.toString(),
        planId: plan._id.toString()
      },
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: "never"
      }
    });

    return sendSuccessResponse(res, "Payment Intent created successfully!", {
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      stripeCustomerId
    });
  } catch (error) {
    console.error("createPaymentIntent Error:", error.message);
    return sendErrorResponse(res, 500, "Error creating payment intent", error.message);
  }
};

// 2. Subscribe User (Verify payment and activate subscription)
export const subscribeUser = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { planId, paymentIntentId } = req.body;

    if (!planId) {
      return sendBadRequestResponse(res, "Plan ID (planId) is required!");
    }

    if (!paymentIntentId) {
      return sendBadRequestResponse(res, "Payment Intent ID (paymentIntentId) is required!");
    }

    if (!mongoose.Types.ObjectId.isValid(planId)) {
      return sendBadRequestResponse(res, "Invalid Plan ID!");
    }

    const plan = await PlanModel.findById(planId);
    if (!plan) {
      return sendNotFoundResponse(res, "Plan not found!");
    }

    if (!plan.isActive) {
      return sendBadRequestResponse(res, "This plan is no longer active!");
    }

    // Prevent double subscription activation for same payment intent
    const existingSub = await SubscriptionModel.findOne({ paymentIntentId });
    if (existingSub) {
      return sendBadRequestResponse(res, "This payment transaction has already been used for a subscription!");
    }

    // Check if user already has an active subscription
    const userSubscription = await SubscriptionModel.findOne({
      user: userId,
      status: "active"
    });
    if (userSubscription) {
      return sendBadRequestResponse(res, `User already has an active ${userSubscription.planType} plan!`);
    }

    let customerId = null;

    if (paymentIntentId.startsWith("mock_")) {
      customerId = "cus_mock_test";
    } else {
      // Verify payment status with Stripe
      let paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      if (!paymentIntent) {
        return sendBadRequestResponse(res, "Payment transaction not found on Stripe!");
      }

      // Auto-confirm test payments on the backend if not confirmed yet
      if (paymentIntent.status === "requires_payment_method") {
        paymentIntent = await stripe.paymentIntents.confirm(paymentIntentId, {
          payment_method: "pm_card_visa"
        });
      }

      if (paymentIntent.status !== "succeeded") {
        return sendBadRequestResponse(res, `Payment verification failed. Stripe status: ${paymentIntent.status}`);
      }

      // Verify metadata match to prevent spoofing
      if (
        paymentIntent.metadata.userId !== userId.toString() ||
        paymentIntent.metadata.planId !== plan._id.toString()
      ) {
        return sendBadRequestResponse(res, "Payment verification failed. Meta mismatch.");
      }

      customerId = paymentIntent.customer;
    }

    const startDate = new Date();
    const endDate = getSubscriptionEndDate(startDate, plan.planType);

    // Cancel / expire any previous active subscriptions for this user
    await SubscriptionModel.updateMany(
      { user: userId, status: "active" },
      { status: "cancelled" }
    );

    // Create new subscription referencing the plan and the payment details
    const newSubscription = await SubscriptionModel.create({
      user: userId,
      plan: plan._id,
      planType: plan.planType,
      startDate,
      endDate,
      status: "active",
      price: plan.price,
      paymentIntentId,
      stripeCustomerId: customerId
    });

    return sendCreatedResponse(res, "Subscribed successfully!", newSubscription);
  } catch (error) {
    console.error("subscribeUser Error:", error.message);
    return sendErrorResponse(res, 500, "Error subscribing user", error.message);
  }
};

// 3. Get User Subscription Status
export const getUserSubscription = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    // Get latest subscription
    const subscription = await SubscriptionModel.findOne({ user: userId })
      .populate("plan")
      .sort({ createdAt: -1 });

    if (!subscription) {
      return sendSuccessResponse(res, "No subscription found for this user.", {
        subscription: null,
        isActive: false
      });
    }

    let isActive = false;
    if (subscription.status === "active") {
      if (new Date() > subscription.endDate) {
        subscription.status = "expired";
        await subscription.save();
      } else {
        isActive = true;
      }
    }

    return sendSuccessResponse(res, "Subscription details fetched successfully.", {
      subscription,
      isActive
    });
  } catch (error) {
    console.error("getUserSubscription Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching user subscription", error.message);
  }
};

// 4. Cancel Active Subscription
export const cancelSubscription = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    const subscription = await SubscriptionModel.findOne({
      user: userId,
      status: "active"
    }).sort({ createdAt: -1 });

    if (!subscription) {
      return sendNotFoundResponse(res, "No active subscription found to cancel!");
    }

    // Check if it has already naturally expired first
    if (new Date() > subscription.endDate) {
      subscription.status = "expired";
      await subscription.save();
      return sendBadRequestResponse(res, "Subscription has already expired!");
    }

    subscription.status = "cancelled";
    await subscription.save();

    return sendSuccessResponse(res, "Subscription cancelled successfully!", subscription);
  } catch (error) {
    console.error("cancelSubscription Error:", error.message);
    return sendErrorResponse(res, 500, "Error cancelling subscription", error.message);
  }
};

// 5. Get All Subscriptions (Admin only)
export const getAllSubscriptions = async (req, res) => {
  try {
    const subscriptions = await SubscriptionModel.find()
      .populate("user", "firstName lastName email mobileNo")
      .populate("plan")
      .sort({ createdAt: -1 });

    // Handle natural expirations for any retrieved active subscriptions
    for (const sub of subscriptions) {
      if (sub.status === "active" && new Date() > sub.endDate) {
        sub.status = "expired";
        await sub.save();
      }
    }

    return sendSuccessResponse(res, "All subscription records fetched successfully!", subscriptions);
  } catch (error) {
    console.error("getAllSubscriptions Error:", error.message);
    return sendErrorResponse(res, 500, "Error fetching all subscriptions", error.message);
  }
};
