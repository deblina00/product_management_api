const express = require("express");
const router = express.Router();
const productCtrl = require("../controllers/productController");
const authMiddleware = require("../middlewares/authMiddleware");

router.post("/", authMiddleware, productCtrl.addProduct);
router.get("/", productCtrl.listProducts);
router.get("/out-of-stock", productCtrl.listOutOfStock);
router.put("/:id", authMiddleware, productCtrl.editProduct);
router.delete("/:id", authMiddleware, productCtrl.deleteProduct);

// send product list email
router.post("/email/send", authMiddleware, productCtrl.emailAllProducts);

module.exports = router;
