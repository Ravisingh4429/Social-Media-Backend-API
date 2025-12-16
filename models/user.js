const mongoose = require("mongoose");
const userSchma = new mongoose.Schema({
  username: {
    type: String,
    trim: true,
    required: true,
    unique: true,
    maxlength: 20,
    minlength: 3,
  },
  email: {
    type: String,
    trim: true,
    required: true,
    unique: true,
    lowercase: true,
  },
  password: { type: String, required: true },
  profile_name: { type: String },
  bio: { type: String, maxlength: 20 },
  account_status: {
    type: String,
    enum: ["active", "disable", "banned"],
    default: "active",
  },
  is_verified: {
    type: Boolean,
    enum: [true, false],
    default: false,
  },
  is_private: {
    type: Boolean,
    enum: [true, false],
    default: false,
  },

  gender: { type: String, enum: ["male", "female", "other"] },
  phone_number: { type: String, trim: true },
  reset_token: { type: String },
  reset_token_expires: { type: Date },
  follower: [{ type: mongoose.Schema.Types.ObjectId, ref: "user" }],
  following: [{ type: mongoose.Schema.Types.ObjectId, ref: "user" }],
  follow_request: [{ type: mongoose.Schema.Types.ObjectId, ref: "user" }],
});
const userModel = mongoose.model("user", userSchma);
module.exports = userModel;
