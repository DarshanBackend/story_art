import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  firstName: { type: String, default: null, trim: true },
  lastName: { type: String, default: null, trim: true },
  mobileNo: {
    type: String,
    default: null,
    unique: true,
    sparse: true,
    match: [/^[0-9]{10}$/, "Please enter a valid 10-digit mobile number"],
  },
  email: {
    type: String,
    lowercase: true,
    trim: true,
    default: null,
    unique: true,
    sparse: true,
    match: [/.+@.+\..+/, "Please enter a valid email address"],
  },
  fcmToken: {
    type: String,
    default: null
  },
  uid: {
    type: String,
    default: null
  },
  password: { type: String, select: false },
  otp: { type: Number, default: null },
  avatar: { type: String, default: null },
  resetOtpExpiry: { type: Date, default: null },
  verified: { type: Boolean, default: false },
  emailVerified: { type: Boolean, default: false },
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user",
  },
  isUserDeleted: {
    type: Boolean,
    default: false
  },
  reasonForDeletion: {
    type: String,
    default: null
  },
  deletedAt: {
    type: Date,
    default: null
  },
  deletionOtpVerified: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

const UserModel = mongoose.model("user", UserSchema);
export default UserModel;