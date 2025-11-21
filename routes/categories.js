const express = require("express");
const router = express.Router();
const categoryCtrl = require("../controllers/categoryController");
const authMiddleware = require("../middlewares/authMiddleware");

router.post("/", authMiddleware, categoryCtrl.addCategory);
router.get("/", categoryCtrl.listCategoriesWithProducts);

module.exports = router;
