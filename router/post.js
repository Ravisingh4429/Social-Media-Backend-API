const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const postupload = require("../config/multer-upload");
const postModel = require("../models/post");
const userModel = require("../models/user");
const path = require("path");
const fs = require("fs/promises");
router.post("/", auth, postupload.array("media", 10), async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ message: "Atlist one file is require" });
  }
  const { caption, tags, locations } = req.body;
  const media = req.files.map((file) => {
    return {
      name: file.filename,
      mediaType: file.mimetype.startsWith("image") ? "image" : "video",
    };
  });
  const newPost = new postModel({
    user: req.user._id,
    caption,
    locations,
    tags,
    media,
  });
  await newPost.save();
  res.status(201).json({ message: "Post successfully", post: newPost });
});

router.get("/myposts", auth, async (req, res) => {
  let { page = 1, limits = 10 } = req.query;
  page = parseInt(page);
  limits = parseInt(limits);
  const post = await postModel
    .find({ user: req.user._id })
    .skip((page - 1) * limits)
    .limit(limits)
    .lean();
  if (post.length === 0) {
    return res.status(404).json({ message: "No post found" });
  }
  res.json(post);
});

router.get("/following", auth, async (req, res) => {
  const user = await userModel.findById(req.user._id).select("following");
  let { page = 1, limits = 10, cursor } = req.query;
  page = parseInt(page);
  limits = parseInt(limits);
  let query = { user: { $in: user.following } };
  if (cursor) {
    query.createdAt = { $lt: new Date(cursor) };
  }

  const posts = await postModel
    .find(query)
    .populate("user", "_id username profile_name")
    .sort({ createdAt: -1 })
    .skip((page - 1) * limits)
    .limit(limits)
    .lean();
  const nextCursor =
    posts.length > 0 ? posts[posts.length - 1].createdAt : null;
  const hashnextpage = posts.length === limits ? true : false;
  res.json({ posts, nextCursor, hashnextpage });
});

router.delete("/:postid", auth, async (req, res) => {
  const postid = req.params.postid;
  const userid = req.user._id;
  const post = await postModel.findById(postid);
  if (!post) {
    return res.status(404).json({ message: "No post found" });
  }
  if (post.user.toString() !== userid) {
    return res
      .status(403)
      .json({ message: "You can't delete post of another person" });
  }
  post.media.forEach(async (file) => {
    const filepath = path.join(__dirname, "../uploads/posts", file.name);
    try {
      await fs.unlink(filepath);
    } catch (error) {
      console.log(`error in deleting file${filepath}`, error);
    }
  });
  await post.deleteOne();
  res.json({ message: "Post delete successfully" });
});

router.patch("/:postid/like", auth, async (req, res) => {
  const postid = req.params.postid;
  const userid = req.user._id;
  const post = await postModel.findById(postid);
  if (!post) {
    return res.status(404).json({ message: "No post found" });
  }
  if (post.likes.includes(userid)) {
    post.likes = post.likes.filter((id) => id.toString() !== userid.toString());
  } else {
    post.likes.push(userid);
  }
  await post.save();
  res
    .status(200)
    .json({ message: "Post updated successfully", likes: post.likes.length });
});

router.post("/:postid/comments", auth, async (req, res) => {
  const postid = req.params.postid;
  const userid = req.user._id;
  const { text } = req.body;
  if (!text) {
    return res.status(400).json({ message: "Please enter a comment" });
  }
  const post = await postModel.findById(postid);
  if (!post) {
    return res.status(404).json({ message: "NO post found" });
  }
  const commenst = {
    user: userid,
    text,
  };
  post.comments.push(commenst);
  await post.save();
  res.status(201).json({
    message: "Comments added successfully",
    comment: post.comments[post.comments.length - 1],
  });
});
router.post("/:postid/:commentid/replie-comment", auth, async (req, res) => {
  const { postid, commentid } = req.params;
  const userid = req.user._id;
  const text = req.body.text;
  if (!text) {
    return res.status(400).json({ message: "Please enter a replie comment" });
  }
  const post = await postModel.findById(postid);
  if (!post) {
    return res.status(404).json({ message: "NO post found" });
  }
  const comment = post.comments.find((id) => id._id.toString() == commentid);
  if (!comment) {
    return res.status(404).json({ message: "NO comment found" });
  }
  const replies = {
    user: userid,
    text,
  };
  comment.replies.push(replies);
  await post.save();
  res.status(201).json({
    message: "replie added successfully",
    replies: comment.replies[comment.replies.length - 1],
  });
});

router.delete("/:postid/comment/:commentid", auth, async (req, res) => {
  const { postid, commentid } = req.params;
  const userid = req.user._id;
  const post = await postModel.findById(postid);

  if (!post) {
    return res.status(404).json({ message: "NO post found" });
  }

  const comment = post.comments.find((id) => id._id.toString() == commentid);
  if (!comment) {
    return res.status(404).json({ message: "NO comment found" });
  }

  if (
    post.user.toString() !== userid.toString() &&
    comment.user.toString() !== userid.toString()
  ) {
    return res.status(403).json({ message: "Access denied" });
  }
  post.comments = post.comments.filter((c) => c._id.toString() !== commentid);
  await post.save();
  return res.status(200).json({ message: "Comment deleted successfully" });
});
module.exports = router;
