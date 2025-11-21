const Category = require("../models/Category");
const Product = require("../models/Product");
const mongoose = require("mongoose");

exports.addCategory = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name)
      return res.status(400).json({ message: "Category name required" });
    const exists = await Category.findOne({ name });
    if (exists)
      return res.status(400).json({ message: "Category already exists" });
    const cat = new Category({ name });
    await cat.save();
    res.status(201).json({ category: cat });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Aggregation: list categories with total number of products and list of products for that category
exports.listCategoriesWithProducts = async (req, res) => {
  try {
    // Using aggregation pipeline on Category
    const results = await Category.aggregate([
      {
        $lookup: {
          from: "products", // collection name in DB
          let: { categoryId: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$category", "$$categoryId"] } } },
            { $project: { name: 1, price: 1, stock: 1, createdAt: 1 } },
          ],
          as: "products",
        },
      },
      {
        $addFields: {
          totalProducts: { $size: "$products" },
        },
      },
      { $project: { name: 1, totalProducts: 1, products: 1 } },
    ]);
    res.json({ categories: results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
