const axios = require('axios');

// IMPORTANT: Replace with your actual SheetDB API endpoint
const SHEETDB_API_ENDPOINT = process.env.SHEETDB_API_ENDPOINT || 'YOUR_SHEETDB_API_ENDPOINT';

class SheetDbService {
  async upsertUser(user) {
    try {
      const payload = {
        id: user._id.toString(),
        telegram_id: user.telegram_id,
        username: user.username || '',
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        display_name: user.display_name,
        phone_e164: user.phoneNumber,
        city: user.location,
        country: '', // This can be added later
        discovery: user.discoverySource,
        language: user.language,
        mi_coins: user.miCoins,
        created_at: user.createdAt.toISOString(),
        updated_at: new Date().toISOString(),
        referral_code: user.referralCode,
        referred_by: user.referredBy ? user.referredBy.toString() : '',
        tags: user.tags.join(','),
        last_message_id: '', // This can be added later
      };

      await axios.post(`${SHEETDB_API_ENDPOINT}?sheet=users`, { data: [payload] }, {
        params: {
          // Use telegram_id as the unique key to prevent duplicates
          // Note: This feature might depend on your SheetDB plan
          // unique: 'telegram_id'
        }
      });
      console.log('User data upserted to SheetDB successfully.');
    } catch (error) {
      console.error('Error upserting user data to SheetDB:', error.message);
      // Implement a retry mechanism here if needed
    }
  }
}

module.exports = new SheetDbService();
