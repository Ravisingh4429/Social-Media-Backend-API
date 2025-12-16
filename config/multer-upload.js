const multer = require("multer");
const storage = multer.diskStorage({
  destination: (req, file, cp) => {
    cp(null, "uploads/posts");
  },
  filename: (req, file, cp) => {
    const timestamps = Date.now();
    const orignalFilename = file.originalname
      .replace(/\s+/g, "-")
      .replace(/[^a-zA-Z.-]/g, "");
    cp(null, `${timestamps}-${orignalFilename}`);
  },
});
const fileFilters = (req, file, cp) => {
  const filetype = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "video/mp4",
    "video/mov",
  ];
  if (filetype.includes(file.mimetype)) {
    cp(null, true);
  } else {
    cp(
      new Error(
        "Invalid file type only JPEG,PNG,GIF,MP4,MOV file type are allowed"
      ),
      false
    );
  }
};
const postupload = multer({
  storage: storage,
  fileFilter: fileFilters,
  limits: {
    fileSize: 15 * 1024 * 1024,
  },
});
module.exports = postupload;
