const express = require('express');
const router = express.Router();
const Purchase = require('../models/purchase');
const User = require('../models/user');

// Add a new purchase
router.post('/', async (req, res) => {
  try {
    const { userId, productIds, totalAmount } = req.body;

    const newPurchase = new Purchase({
      user: userId,
      products: productIds,
      totalAmount,
    });

    await newPurchase.save();

    // Add purchase to user's history
    const user = await User.findById(userId);
    user.purchaseHistory.push(newPurchase._id);
    await user.save();

    res.status(201).json(newPurchase);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
});

module.exports = router;
