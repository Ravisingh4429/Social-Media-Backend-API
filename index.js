require("dotenv").config();
const express = require("express");
const { Server } = require("socket.io");
const http = require("http");
const userRouter = require("./router/user");
const postRouter = require("./router/post");
const chatsRouter = require("./router/chats");
const cors = require("cors");
const mongoose = require("mongoose");
const messageModel = require("./models/messages");
const chatModel = require("./models/chats");
const app = express();
app.use(cors());
app.use(express.json());
mongoose
  .connect(process.env.MONGOOSE_CONNECT)
  .then(() => {
    console.log("DB connected");
  })
  .catch((err) => console.log(`DB not connect check it!${err}`));
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});
app.use("/api/user", userRouter);
app.use("/api/post", postRouter);
app.use("/api/chats", chatsRouter);
const PORT = process.env.PORT || 3000;
io.on("connection", (socket) => {
  console.log("A user connectd");
  socket.on("joinRoom", (chatId) => {
    socket.join(chatId);
    console.log(`user ${socket.id} join room: ${chatId}`);
  });

  socket.on("typing", ({ chatId, username }) => {
    socket.to(chatId).emit("showTyping", `${username} is typing...`);
  });

  socket.on("stopTyping", ({ chatId }) => {
    socket.to(chatId).emit("hideTyping");
  });

  socket.on("sendMessage", async ({ content, chatId, userId }) => {
    if (!content) {
      socket.emit("errorInSendMessage", "Content is required");
      return;
    }

    const chat = await chatModel.findById(chatId);

    if (!chat || !chat.paticipants.includes(userId)) {
      socket.emit("errorInSendMessage", "Access denied!");
      return;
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

    io.to(chatId).emit("getMessage", populateMessage);
  });
});
server.listen(PORT, () => console.log(`server is running in ${PORT}`));
