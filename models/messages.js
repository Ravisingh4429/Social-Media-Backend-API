const mongoose = require("mongoose");
const messageSchma = new mongoose.Schema(
  {
    chatId: { type: mongoose.Schema.Types.ObjectId, ref: "chat" },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "user" },
    content: { type: String, required: true },
    status: {
      type: String,
      enum: ["Sent", "Delivered", "Read"],
      default: "Sent",
    },
  },
  { timestamps: true }
);
const messageModel = mongoose.model("message", messageSchma);
module.exports = messageModel;
