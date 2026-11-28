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
import { createHighlightCategory, getAllHighlightCategories, getHighlightCategoryById, updateHighlightCategory, deleteHighlightCategory } from "../controller/highlightCategory.controller.js";
import { createHighlightIcon, getIconsByhighlightCategoryId, getHighlightIconById, deleteHighlightIcon, getAllHighlightIcons, updateHighlightIcon } from "../controller/highlightIcon.controller.js";
import { createCollectionCategory, deleteCollectionCategory, getAllCollectionCategories, getCollectionCategoryById, updateCollectionCategory } from "../controller/collectionCategory.controller.js";
import { getWishlistHighlightStickers, toggleWishlistHighlightSticker } from "../controller/wishlistHighlightSticker.controller.js";
import { createCollectionTemplate, getAllCollectionTemplates, getTemplatesByCollectionCategoryId, getCollectionTemplateById, updateCollectionTemplate, deleteCollectionTemplate } from "../controller/collectionTemplate.controller.js";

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

// --- Highlight Category Routes ---
router.post("/createHighlightCategory", UserAuth, adminAuth, createHighlightCategory);
router.get("/getAllHighlightCategories", getAllHighlightCategories);
router.get("/getHighlightCategoryById/:id", getHighlightCategoryById);
router.put("/updateHighlightCategory/:id", UserAuth, adminAuth, updateHighlightCategory);
router.delete("/deleteHighlightCategory/:id", UserAuth, adminAuth, deleteHighlightCategory);

// --- Highlight Icon Routes ---
router.post("/createHighlightIcon", UserAuth, adminAuth, upload.single("iconImage"), createHighlightIcon);
router.get("/getAllHighlightIcons", getAllHighlightIcons);
router.get("/getIconsByhighlightCategoryId/:highlightCategoryId", getIconsByhighlightCategoryId);
router.get("/getHighlightIconById/:id", getHighlightIconById);
router.put("/updateHighlightIcon/:id", UserAuth, adminAuth, upload.single("iconImage"), updateHighlightIcon);
router.delete("/deleteHighlightIcon/:id", UserAuth, adminAuth, deleteHighlightIcon);


// --- Collection Category Routes ---
router.post("/createCollectionCategory", UserAuth, adminAuth, createCollectionCategory);
router.get("/getAllCollectionCategories", getAllCollectionCategories);
router.get("/getCollectionCategoryById/:id", getCollectionCategoryById);
router.put("/updateCollectionCategory/:id", UserAuth, adminAuth, updateCollectionCategory);
router.delete("/deleteCollectionCategory/:id", UserAuth, adminAuth, deleteCollectionCategory);

// Multer config for Template multiple files upload
const uploadTemplateFiles = upload.fields([
  { name: "showimage", maxCount: 1 },
  { name: "editableimage", maxCount: 1 },
  { name: "jsonFile", maxCount: 1 },
  { name: "fontFile", maxCount: 1 }
]);

// --- Collection Template Routes ---
router.post("/createCollectionTemplate", UserAuth, adminAuth, uploadTemplateFiles, createCollectionTemplate);
router.get("/getAllCollectionTemplates", getAllCollectionTemplates);
router.get("/getTemplatesByCollectionCategoryId/:collectionCategoryId", getTemplatesByCollectionCategoryId);
router.get("/getCollectionTemplateById/:id", getCollectionTemplateById);
router.put("/updateCollectionTemplate/:id", UserAuth, adminAuth, uploadTemplateFiles, updateCollectionTemplate);
router.delete("/deleteCollectionTemplate/:id", UserAuth, adminAuth, deleteCollectionTemplate);

// --- Wishlist Highlight Sticker Routes ---
router.post("/toggleWishlistHighlightSticker", UserAuth, toggleWishlistHighlightSticker);
router.get("/getWishlistHighlightStickers", UserAuth, getWishlistHighlightStickers);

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