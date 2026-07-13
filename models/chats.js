const mongoose = require("mongoose");
const chatsSchma = new mongoose.Schema(
  {
    paticipants: [{ type: mongoose.Schema.Types.ObjectId, ref: "user" }],
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: "message" },
  },
  { timestamps: true }
);
const chatModel = mongoose.model("chat", chatsSchma);
module.exports = chatModel;
