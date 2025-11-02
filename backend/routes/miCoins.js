const express = require('express');
const router = express.Router();
const User = require('../models/user');
const MiCoin = require('../models/miCoin');

// Get coin balance for a user
router.get('/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ miCoins: user.miCoins });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
});

// Earn coins
router.post('/earn', async (req, res) => {
  try {
    const { userId, points, description } = req.body;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.miCoins += points;
    await user.save();

    const newTransaction = new MiCoin({
      user: userId,
      points,
      transactionType: 'earn',
      description,
    });
    await newTransaction.save();

    res.json({ message: 'Coins earned successfully', newBalance: user.miCoins });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
});

// Redeem coins
router.post('/redeem', async (req, res) => {
  try {
    const { userId, points, description } = req.body;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.miCoins < points) {
      return res.status(400).json({ message: 'Insufficient coins' });
    }

    user.miCoins -= points;
    await user.save();

    const newTransaction = new MiCoin({
      user: userId,
      points,
      transactionType: 'redeem',
      description,
    });
    await newTransaction.save();

    res.json({ message: 'Coins redeemed successfully', newBalance: user.miCoins });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
});

module.exports = router;
