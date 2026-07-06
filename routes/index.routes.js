import express from "express";
import { AuthController } from "../controller/auth.controller.js";
import { UserAuth, adminAuth, OptionalUserAuth } from "../middleware/auth.middleware.js";
import { upload, listBucketObjects, deleteManyFromS3 } from "../middleware/imageupload.js";
import { sendEmailOtpController, verifyEmailOtpController, deleteAccountController, } from "../controller/user.controller.js";
import { sendResponse, sendSuccessResponse } from "../utils/Response.utils.js";
import { createSubscriptionInfo, getAllSubscriptionInfo, getSubscriptionInfoById, updateSubscriptionInfo, deleteSubscriptionInfo } from "../controller/subscriptionInfo.controller.js";
import { createPrivacyPolicy, getAllPrivacyPolicy, getPrivacyPolicyById, updatePrivacyPolicy, deletePrivacyPolicy } from "../controller/privacyPolicy.controller.js";
import { createFeedback, getAllFeedback, getFeedbackById, updateFeedback, deleteFeedback } from "../controller/feedback.controller.js";
import { createTermsOfUse, deleteTermsOfUse, getAllTermsOfUse, getTermsOfUseById, updateTermsOfUse } from "../controller/termsOfUse.controller.js";
import { subscribeUser, getUserSubscription, cancelSubscription, getAllSubscriptions, createPaymentIntent } from "../controller/subscription.controller.js";
import { createPlan, getAllPlans, getPlanById, updatePlan, deletePlan } from "../controller/plan.controller.js";

const router = express.Router();

// --- Auth Routes ---
router.post("/auth/send-otp", AuthController.sendOtp);
router.post("/auth/verify-otp", AuthController.verifyOtp);
router.post("/auth/google", AuthController.googleLogin);
router.get("/auth/me", UserAuth, AuthController.getUser);
router.post("/auth/logout", OptionalUserAuth, AuthController.logout);

router.post("/user/email/send-otp", UserAuth, sendEmailOtpController);
router.post("/user/email/verify-otp", UserAuth, verifyEmailOtpController);
router.post("/user/delete-account", UserAuth, deleteAccountController);

// --- Subscription Info Routes ---
router.post("/createsubscription-info", UserAuth, adminAuth, createSubscriptionInfo);
router.get("/getAllSubscriptionInfo", getAllSubscriptionInfo);
router.get("/getSubscriptionInfoById/:id", getSubscriptionInfoById);
router.put("/updateSubscriptionInfo/:id", UserAuth, adminAuth, updateSubscriptionInfo);
router.delete("/deleteSubscriptionInfo/:id", UserAuth, adminAuth, deleteSubscriptionInfo);

// --- Subscription Plan Routes (Admin configured) ---
router.post("/createPlan", UserAuth, adminAuth, createPlan);
router.get("/getAllPlans", getAllPlans);
router.get("/getPlanById/:id", getPlanById);
router.put("/updatePlan/:id", UserAuth, adminAuth, updatePlan);
router.delete("/deletePlan/:id", UserAuth, adminAuth, deletePlan);

// --- User Subscription  Routes ---
router.post("/createPaymentIntent", UserAuth, createPaymentIntent);
router.post("/subscribeUser", UserAuth, subscribeUser);
router.get("/getUserSubscription", UserAuth, getUserSubscription);
router.post("/cancel", UserAuth, cancelSubscription);
router.get("/getAllSubscriptions", UserAuth, adminAuth, getAllSubscriptions);

// --- Privacy Policy Routes ---
router.post("/createPrivacyPolicy", UserAuth, adminAuth, createPrivacyPolicy);
router.get("/getAllPrivacyPolicy", getAllPrivacyPolicy);
router.get("/getPrivacyPolicyById/:id", getPrivacyPolicyById);
router.put("/updatePrivacyPolicy/:id", UserAuth, adminAuth, updatePrivacyPolicy);
router.delete("/deletePrivacyPolicy/:id", UserAuth, adminAuth, deletePrivacyPolicy);

// --- Feedback Routes ---
router.post("/createFeedback", UserAuth, createFeedback);
router.get("/getAllFeedback", UserAuth, adminAuth, getAllFeedback);
router.get("/getFeedbackById/:id", UserAuth, adminAuth, getFeedbackById);
router.put("/updateFeedback/:id", UserAuth, updateFeedback);
router.delete("/deleteFeedback/:id", UserAuth, deleteFeedback);

// --- TermsOfUse Routes ---
router.post("/createTermsOfUse", UserAuth, adminAuth, createTermsOfUse);
router.get("/getAllTermsOfUse", getAllTermsOfUse);
router.get("/getTermsOfUseById/:id", getTermsOfUseById);
router.put("/updateTermsOfUse/:id", UserAuth, adminAuth, updateTermsOfUse);
router.delete("/deleteTermsOfUse/:id", UserAuth, adminAuth, deleteTermsOfUse);

//aws
router.get("/list", async (req, res) => {
  try {
    const images = await listBucketObjects();

    return sendSuccessResponse(res, "Get all images successfully", {
      total: images.length,
      images: images.map((e, index) => { return `${e.url}` })
    })
  } catch (error) {
    console.log("ERROR WHIWL GET ALL IMAGE FROM S3");
    return sendResponse(res, 500, "ERROR WHILE GET ALL IMAGE FROM S3", error)
  }
});

router.delete("/deleteMany", async (req, res) => {
  try {
    const { images } = req.body;
    if (!Array.isArray(images) || !images.length) return sendResponse(res, 400, "URLs array required");

    const keys = images.map(url => {
      const key = String(url).split(".amazonaws.com/")[1];
      return key;
    }).filter(Boolean);

    if (!keys.length) return sendResponse(res, 400, "Invalid S3 URLs");

    await deleteManyFromS3(keys);

    return sendSuccessResponse(res, "Deleted multiple files", {
      deleted: keys.length,
      keys
    });
  } catch (error) {
    return sendResponse(res, 500, "Delete many error", error);
  }
});

export default router;