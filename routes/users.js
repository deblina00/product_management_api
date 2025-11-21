const express = require("express");
const router = express.Router();
const userCtrl = require("../controllers/userController");
const authMiddleware = require("../middlewares/authMiddleware");
const { upload } = require("../middlewares/uploadMiddleware");

router.get("/me", authMiddleware, userCtrl.getProfile);
router.put(
  "/me",
  authMiddleware,
  upload.single("profilePicture"),
  userCtrl.editProfile
);

module.exports = router;
