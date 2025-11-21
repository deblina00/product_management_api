const User = require("../models/User");
const fs = require("fs");
const path = require("path");

exports.getProfile = async (req, res) => {
  // req.user is set by authMiddleware (without password)
  res.json({ user: req.user });
};

exports.editProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const updates = {};
    if (req.body.name) updates.name = req.body.name;
    if (req.body.email) updates.email = req.body.email; // to change email; in production re-verify
    if (req.file) {
      // store relative path
      updates.profilePicture = `/uploads/${req.file.filename}`;
      // optional: remove old picture
      if (req.user.profilePicture) {
        const old = path.join(
          __dirname,
          "..",
          req.user.profilePicture.replace(/^\//, "")
        );
        fs.unlink(old, (err) => {
          // ignore errors
        });
      }
    }

    const updated = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, select: "-password" }
    );
    res.json({ user: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
