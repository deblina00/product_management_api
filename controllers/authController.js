const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { sendEmail } = require("../utils/mailer");
const { BASE_URL, JWT_SECRET, JWT_EXPIRES_IN } = process.env;

const generateToken = (payload, expiresIn = JWT_EXPIRES_IN || "7d") =>
  jwt.sign(payload, JWT_SECRET, { expiresIn });

exports.signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: "Missing fields" });

    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ message: "Email already registered" });

    const user = new User({ name, email, password });
    await user.save();

    // verification token
    const token = generateToken({ id: user._id }, "2d");
    const url = `${BASE_URL}/api/auth/verify?token=${token}`;

    const html = `
      <p>Hello ${user.name},</p>
      <p>Click the link below to verify your email:</p>
      <a href="${url}">${url}</a>
      <p>This link expires in 48 hours.</p>
    `;
    await sendEmail({ to: user.email, subject: "Verify your email", html });

    res
      .status(201)
      .json({ message: "User registered. Verification email sent." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const token = req.query.token || req.body.token;
    if (!token) return res.status(400).json({ message: "Missing token" });
    const decoded = jwt.verify(token, JWT_SECRET);
    const userId = decoded.id;
    const user = await User.findById(userId);
    if (!user)
      return res
        .status(400)
        .json({ message: "Invalid token or user not found" });
    if (user.isVerified) return res.json({ message: "User already verified" });

    user.isVerified = true;
    await user.save();

    res.json({ message: "Email verified successfully" });
  } catch (err) {
    console.error(err);
    res.status(400).json({ message: "Invalid or expired token" });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: "Missing credentials" });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const isMatch = await user.comparePassword(password);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid credentials" });

    if (!user.isVerified) {
      return res.status(403).json({ message: "Email not verified" });
    }

    const token = generateToken({ id: user._id });
    res.json({ token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
