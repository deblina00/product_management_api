const Product = require("../models/Product");
const Category = require("../models/Category");
const mongoose = require("mongoose");
const { sendEmail } = require("../utils/mailer");

// Add product
exports.addProduct = async (req, res) => {
  try {
    const { name, price, category, stock } = req.body;
    if (!name || price === undefined || !category)
      return res.status(400).json({ message: "Missing fields" });

    // ensure category exists
    const cat = await Category.findById(category);
    if (!cat) return res.status(400).json({ message: "Invalid category" });

    const product = new Product({
      name,
      price: Number(price),
      category: cat._id,
      stock: Number(stock || 0),
    });
    await product.save();
    res.status(201).json({ product });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// List products (aggregation to include category name without populate)
exports.listProducts = async (req, res) => {
  try {
    const products = await Product.aggregate([
      {
        $lookup: {
          from: "categories",
          localField: "category",
          foreignField: "_id",
          as: "categoryInfo",
        },
      },
      { $unwind: { path: "$categoryInfo", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: 1,
          price: 1,
          stock: 1,
          createdAt: 1,
          category: { _id: "$categoryInfo._id", name: "$categoryInfo.name" },
        },
      },
    ]);
    res.json({ products });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Edit product
exports.editProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {};
    if (req.body.name) updates.name = req.body.name;
    if (req.body.price !== undefined) updates.price = Number(req.body.price);
    if (req.body.stock !== undefined) updates.stock = Number(req.body.stock);
    if (req.body.category) {
      // validate category id
      const cat = await Category.findById(req.body.category);
      if (!cat) return res.status(400).json({ message: "Invalid category" });
      updates.category = cat._id;
    }

    const updated = await Product.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: "Product not found" });
    res.json({ product: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Delete product
exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: "Product not found" });
    res.json({ message: "Product deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// List products whose stock < 1 (i.e., less than 1)
exports.listOutOfStock = async (req, res) => {
  try {
    const products = await Product.aggregate([
      { $match: { stock: { $lt: 1 } } },
      {
        $lookup: {
          from: "categories",
          localField: "category",
          foreignField: "_id",
          as: "categoryInfo",
        },
      },
      { $unwind: { path: "$categoryInfo", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: 1,
          price: 1,
          stock: 1,
          category: { _id: "$categoryInfo._id", name: "$categoryInfo.name" },
        },
      },
    ]);
    res.json({ products });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Send all product lists to a user's email in table format
exports.emailAllProducts = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email)
      return res.status(400).json({ message: "Recipient email required" });

    // fetch all products with category name using aggregation
    const products = await Product.aggregate([
      {
        $lookup: {
          from: "categories",
          localField: "category",
          foreignField: "_id",
          as: "categoryInfo",
        },
      },
      { $unwind: { path: "$categoryInfo", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: 1,
          price: 1,
          stock: 1,
          category: "$categoryInfo.name",
          createdAt: 1,
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    // create HTML table
    let rows = "";
    for (const p of products) {
      rows += `<tr>
        <td>${p.name}</td>
        <td>${p.category || ""}</td>
        <td>${p.price}</td>
        <td>${p.stock}</td>
        <td>${new Date(p.createdAt).toLocaleString()}</td>
      </tr>`;
    }

    const html = `
      <h3>All Products</h3>
      <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse">
        <thead>
          <tr>
            <th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Created At</th>
          </tr>
        </thead>
        <tbody>
          ${rows || '<tr><td colspan="5">No products</td></tr>'}
        </tbody>
      </table>
    `;

    await sendEmail({ to: email, subject: "All Products List", html });

    res.json({ message: "Email sent" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
