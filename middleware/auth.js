const jwt = require("jsonwebtoken");
const authmiddleware = (req, res, next) => {
  const authheader = req.headers.authorization;
  if (!authheader || !authheader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "authorization token is required" });
  }

  const token = authheader.split(" ")[1]; 
  try {
    const decodeduser = jwt.verify(token, process.env.JWT_TOKEN);
    req.user = decodeduser;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
module.exports = authmiddleware;
