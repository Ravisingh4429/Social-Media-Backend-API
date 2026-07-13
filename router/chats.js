const routes = require("express").Router();
const auth = require("../middleware/auth");
const chatModel = require("../models/chats");
const messageModel = require("../models/messages");
routes.get("/", auth, async (req, res) => {
  const userId = req.user._id;
  const chats = await chatModel
    .find({ paticipants: userId })
    .populate("paticipants", "_id username")
    .populate({
      path: "lastMessage",
      select: "sender content createdAt",
      populate: {
        path: "sender",
        select: "username",
      },
    })
    .sort({ updatedAt: -1 });
  res.json(chats);
});
// one chats
routes.get("/:chatId/message", auth, async (req, res) => {
  try {
    const { chatId } = req.params;
    let { page = 1, limit = 10 } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);
    const message = await messageModel
      .find({ chatId })
      .populate("sender", "_id username")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    const hasPreviousMessage = message.length === limit ? true : false;
    res.json({ message, hasPreviousMessage, page, limit });
  } catch (error) {
    return res.status(500).json({ message: "internal server error", error });
  }
});

// chat create

routes.post("/createchat", auth, async (req, res) => {
  try {
    const user = req.user._id;
    const reciverids = req.body.reciverid;

    if (!reciverids)
      return res.status(400).json({ message: "reciver id is required" });
    let chat = await chatModel.findOne({
      paticipants: { $all: [user, reciverids], $size: 2 },
    });
    if (!chat) {
      chat = new chatModel({
        paticipants: [user, reciverids],
      });
      await chat.save();
    }
    res.status(201).json({ chat });
  } catch (error) {
    return res.status(500).json({ message: "internal server error", error });
  }
});

// send message

routes.post("/message", auth, async (req, res) => {
  try {
    const { content, chatId } = req.body;
    const userId = req.user._id;
    if (!content)
      return res.status(400).json({ message: "Content is required" });
    const chat = await chatModel.findById(chatId);

    if (!chat || !chat.paticipants.includes(userId)) {
      return res.status(403).json({ message: "Access denied!" });
    }

    const message = new messageModel({
      chatId: chat._id,
      sender: userId,
      content,
    });
    await message.save();
    chat.lastMessage = message._id;
    await chat.save();
    const populateMessage = await messageModel
      .findById(message._id)
      .populate("sender", "_id username");
    res.status(201).json({ message: populateMessage });
  } catch (error) {
    return res.status(500).json({ message: "internal server error", error });
  }
});
module.exports = routes;
