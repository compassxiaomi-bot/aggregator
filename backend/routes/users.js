const express = require('express');
const router = express.Router();
const User = require('../models/user');

// User registration
router.post('/register', async (req, res) => {
  try {
    const { fullName, phoneNumber, location, discoverySource, personalDetails, referredByCode } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ phoneNumber });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Create new user
    const newUser = new User({
      fullName,
      phoneNumber,
      location,
      discoverySource,
      personalDetails,
    });

    // Handle referral
    if (referredByCode) {
      const referrer = await User.findOne({ referralCode: referredByCode });
      if (referrer) {
        newUser.referredBy = referrer._id;
        // Award Mi-Coins to the referrer (to be implemented later)
        referrer.miCoins += 10; // Example: 10 coins per referral
        await referrer.save();
      }
    }

    // Generate a simple referral code
    newUser.referralCode = Math.random().toString(36).substring(2, 10);

    await newUser.save();
    res.status(201).json(newUser);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
});

// Get user profile
router.get('/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).populate('purchaseHistory');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
});

// Update user profile
router.put('/:userId', async (req, res) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(req.params.userId, req.body, { new: true });
    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
});

// Add tags to user
router.post('/:userId/tags', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    user.tags.push(...req.body.tags);
    await user.save();
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
});

// Get all users
router.get('/', async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
});

// Test registration endpoint
router.post('/register_test', async (req, res) => {
    try {
        const { telegram_id, display_name, phoneNumber, location, discoverySource } = req.body;
        const newUser = new User({
            telegram_id,
            display_name,
            phoneNumber,
            location,
            discoverySource,
            miCoins: 100, // Award initial Mi-Coins
            registration_step: 'complete'
        });
        await newUser.save();
        res.status(201).json(newUser);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
});

module.exports = router;
