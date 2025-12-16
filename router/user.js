const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const userModel = require("../models/user");
const authmiddleware = require("../middleware/auth");
const sendSMTPEmail = require("../config/smtp");

router.post("/", async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(404).json({
      success: false,
      message: "username ,email,password is required",
    });
  }
  const userTaken = await userModel.findOne({ username });
  if (userTaken) {
    return res.status(400).json({ message: "user name is taken" });
  }
  const userEmail = await userModel.findOne({ email });
  if (userEmail) {
    return res.status(400).json({ message: "email is already in use" });
  }
  const hashPassword = await bcrypt.hash(password, 10);
  const userNEW = new userModel({
    username,
    email,
    password: hashPassword,
  });
  await userNEW.save();
  const token = tokenGernate({
    _id: userNEW._id,
    username: userNEW.username,
  });
  res.json(token);
});
router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: "Email and password required" });
  }
  const user = await userModel.findOne({ username });
  if (!user) {
    return res.status(401).json({ message: "invalid creditions" });
  }
  const hashPasswordCheck = await bcrypt.compare(password, user.password);
  if (!hashPasswordCheck) {
    return res.status(401).json({ message: "invalid creditions" });
  }
  const token = tokenGernate({ _id: user._id, username: user.username });
  // console.log(hashPasswordCheck);
  res.json(token);
});

router.get("/", authmiddleware, async (req, res) => {
  const user = await userModel.findById(req.user._id).select("-password");
  if (!user) {
    return res.status(404).json({ message: "user not found" });
  }
  res.json(user);
});

router.post("/request-password-reset", async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ message: "Please enter a email" });
  }
  let user = await userModel.findOne({ email });
  if (!user) {
    return res.status(404).json({
      message: "User not found kindly check email or first register with us",
    });
  }
  const reset_token = jwt.sign({ _id: user._id }, process.env.JWT_TOKEN, {
    expiresIn: "1h",
  });
  user.reset_token = reset_token;
  user.reset_token_expires = Date.now() + 60 * 60 * 1000;
  await user.save();
  const subject = "Password reset request for message karo";
  const text = `click this link to reset your password:https://message-karo/reset-password?resettoken=${reset_token}`;
  sendSMTPEmail(user.email, subject, text);
  res.json({ message: "password reset link send on email", reset_token });
});

router.post("/reset-password", async (req, res) => {
  const { reset_token, new_password } = req.body;
  const decodeduser = jwt.verify(reset_token, process.env.JWT_TOKEN);
  let user = await userModel.findById(decodeduser._id);
  if (
    !user ||
    user.reset_token !== reset_token ||
    user.reset_token_expires <= Date.now()
  ) {
    return res.status(400).json({ message: "invalid token or expired token" });
  }
  const hashPassword = await bcrypt.hash(new_password, 10);
  user.password = hashPassword;
  user.reset_token = null;
  user.reset_token_expires = null;
  await user.save();
  res.json({ message: "Password reset successfuly" });
});
// follow a user
router.post("/:userid/follow", authmiddleware, async (req, res) => {
  const followId = req.params.userid;
  if (followId === req.user._id) {
    return res.status(400).json({ message: "You can not follow your self" });
  }
  const findfollowid = await userModel.findById(followId);
  if (!findfollowid) {
    return res.status(404).json({ message: "This is not a valid user id" });
  }
  const currentuser = await userModel.findById(req.user._id);
  if (!currentuser) {
    return res.status(404).json({ message: "This is not a valid user id" });
  }
  if (findfollowid.is_private) {
    if (findfollowid.follow_request.includes(req.user._id)) {
      return res
        .status(400)
        .json({ message: "You already sent the request to follow" });
    } else {
      findfollowid.follow_request.push(req.user._id);
      await findfollowid.save();
      return res.json({ message: "follow request sent to user" });
    }
  } else {
    if (findfollowid.follower.includes(req.user._id)) {
      return res
        .status(400)
        .json({ message: "You already follow this account" });
    } else {
      findfollowid.follower.push(req.user._id);
      currentuser.following.push(followId);
      await findfollowid.save();
      await currentuser.save();
      return res.json({ message: "User  followed successfully" });
    }
  }
});
// reject follow request
router.post(
  "/reject-request/:requesterid",
  authmiddleware,
  async (req, res) => {
    const requesterid = req.params.requesterid;
    const currentuserid = req.user._id;
    if (requesterid === currentuserid) {
      return res.status(400).json({ message: "You can not follow your self" });
    }
    const requesterUser = await userModel.findById(requesterid);
    if (!requesterUser) {
      return res.status(404).json({ message: "This is not a valid user id" });
    }
    const currentuser = await userModel.findById(currentuserid);
    if (!currentuser) {
      return res.status(404).json({ message: "This is not a valid user id" });
    }
    if (!currentuser.follow_request.includes(requesterid)) {
      return res.status(400).json({ message: "no follow request found" });
    }
    const updated_requests = currentuser.follow_request.filter(
      (id) => id.toString() !== requesterid
    );
    currentuser.follow_request = updated_requests;
    await currentuser.save();
    return res.json({ message: "follow request rejected" });
  }
);
// accept follow request
router.post(
  "/accept-request/:requesterid",
  authmiddleware,
  async (req, res) => {
    const requesterid = req.params.requesterid;
    const currentuserid = req.user._id;
    if (requesterid === currentuserid) {
      return res.status(400).json({ message: "You can not follow your self" });
    }
    const requesterUser = await userModel.findById(requesterid);
    if (!requesterUser) {
      return res.status(404).json({ message: "This is not a valid user id" });
    }
    const currentuser = await userModel.findById(currentuserid);
    if (!currentuser) {
      return res.status(404).json({ message: "This is not a valid user id" });
    }
    if (!currentuser.follow_request.includes(requesterid)) {
      return res.status(400).json({ message: "no follow request found" });
    }
    const updated_requests = currentuser.follow_request.filter(
      (id) => id.toString() !== requesterid
    );
    currentuser.follow_request = updated_requests;
    currentuser.following.push(requesterid);
    requesterUser.follower.push(currentuser);
    await currentuser.save();
    await requesterUser.save();

    return res.json({ message: "follow request accepted" });
  }
);
// see other user followers list
router.get("/:userid/followers", authmiddleware, async (req, res) => {
  const userID = req.params.userid;
  const currentuser = req.user._id;
  const userExist = await userModel
    .findById(userID)
    .populate("follower", "_id username");
  if (!userExist) {
    return res.status(404).json({ message: "No user found" });
  }
  const currentuserexist = await userModel.findById(currentuser);
  if (!currentuserexist) {
    return res.status(404).json({ message: "No user found" });
  }
  if (userExist.following.includes(currentuser) || !userExist.is_private) {
    return res.json(userExist.follower);
  } else {
    return res.json({
      message: "Can't get follower list - account is private",
    });
  }
});
// see other user following list
router.get("/:userid/following", authmiddleware, async (req, res) => {
  const userID = req.params.userid;
  const currentuser = req.user._id;
  const userExist = await userModel
    .findById(userID)
    .populate("following", "_id username");
  if (!userExist) {
    return res.status(404).json({ message: "No user found" });
  }
  const currentuserexist = await userModel.findById(currentuser);
  if (!currentuserexist) {
    return res.status(404).json({ message: "No user found" });
  }
  if (userExist.follower.includes(currentuser) || !userExist.is_private) {
    return res.json(userExist.follower);
  } else {
    return res.json({
      message: "Can't get following list - account is private",
    });
  }
});
// unfollow
router.post("/:userid/unfollow", authmiddleware, async (req, res) => {
  const userId = req.params.userid;
  const currentuserid = req.user._id;
  const user = await userModel.findById(userId);
  if (!user) {
    return res.status(400).json({ message: "no user found" });
  }
  const currentuser = await userModel.findById(currentuserid);
  if (!currentuser) {
    return res.status(400).json({ message: "no user found" });
  }
  if (userId === currentuserid) {
    return res.status(400).json({ message: "you can't unfollow you" });
  }
  if (!user.follower.includes(currentuserid)) {
    return res.status(400).json({ message: "this person is not follow you" });
  }
  const updated_follower_list = user.follower.filter(
    (id) => id.toString() !== currentuserid
  );
  const updated_following_list = currentuser.following.filter(
    (id) => id.toString() !== userId
  );
  user.follower = updated_follower_list;
  currentuser.following = updated_following_list;
  await currentuser.save();
  await user.save();
  res.json({ message: "Unfollow successfully" });
});
const tokenGernate = (data) => {
  return jwt.sign(data, process.env.JWT_TOKEN);
};
module.exports = router;
