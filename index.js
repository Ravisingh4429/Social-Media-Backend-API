require("dotenv").config();
const express = require("express");
const userRouter = require("./router/user");
const postRouter = require("./router/post");
const cors = require("cors");
const mongoose = require("mongoose");
const app = express();
app.use(cors());
app.use(express.json());
mongoose
  .connect(process.env.MONGOOSE_CONNECT)
  .then(() => {
    console.log("DB connected");
  })
  .catch((err) => console.log(`DB not connect check it!${err}`));

app.use("/api/user", userRouter);
app.use("/api/post", postRouter);
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`server is running in ${PORT}`));
