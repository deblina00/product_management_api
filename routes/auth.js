const express = require("express");
const router = express.Router();
const authCtrl = require("../controllers/authController");

router.post("/signup", authCtrl.signup);
router.get("/verify", authCtrl.verifyEmail); // GET link with ?token=...
router.post("/verify", authCtrl.verifyEmail); // also support POST
router.post("/login", authCtrl.login);

module.exports = router;
