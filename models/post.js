const mongoose = require("mongoose");
const commentSchma = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
  text: { type: String, required: true, maxlength: 100 },
  createdAt: { type: Date, default: Date.now() },
  replies: [
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
        required: true,
      },
      text: { type: String, required: true, maxlength: 100 },
      createdAt: { type: Date, default: Date.now() },
    },
  ],
});
const postSchma = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
    media: [
      {
        name: { type: String, required: true },
        mediaType: { type: String, enum: ["image", "video"], required: true },
      },
    ],
    caption: { type: String },
    likes: [
      { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
    ],
    tags: [{ type: String }],
    locations: { type: String },
    comments: [commentSchma],
  },
  {
    timestamps: true,
  }
);

const postModel = mongoose.model("post", postSchma);
module.exports = postModel;
