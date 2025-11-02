// bot.js
const TelegramBot = require('node-telegram-bot-api');
const i18n = require('./services/i18n');
const User = require('./models/user');

// IMPORTANT: Replace with your actual Telegram Bot Token
const token = process.env.TELEGRAM_BOT_TOKEN || 'YOUR_TELEGRAM_BOT_TOKEN';

const bot = new TelegramBot(token, { polling: true });

console.log('Bot server started...');

// Handler for the /start command
bot.onText(/\/start/, async (msg, match) => {
  const chatId = msg.chat.id;
  const referralCode = match.input.split(' ')[1];

  if (referralCode) {
    // Store the referral code to be processed after registration
    await User.findOneAndUpdate({ telegram_id: chatId }, { referredByCode: referralCode }, { upsert: true });
  }

  const opts = {
    reply_markup: {
      inline_keyboard: [
        [
          { text: '🇺🇿 Uzbek', callback_data: 'set_lang_uz' },
          { text: '🇬🇧 English', callback_data: 'set_lang_en' },
          { text: '🇷🇺 Русский', callback_data: 'set_lang_ru' },
        ],
      ],
    },
  };

  bot.sendMessage(chatId, 'Welcome to Xiaomi Club! Please choose your language.\n\nXiaomi klubiga xush kelibsiz! Iltimos, tilingizni tanlang.\n\nДобро пожаловать в клуб Xiaomi! Пожалуйста, выберите ваш язык.', opts);
});

// Handler for callback queries (language selection)
bot.on('callback_query', async (callbackQuery) => {
  const msg = callbackQuery.message;
  const chatId = msg.chat.id;
  const data = callbackQuery.data;

  if (data.startsWith('set_lang_')) {
    const lang = data.split('_')[2];
    i18n.setLocale(lang);

    // Save the user's language preference
    await User.findOneAndUpdate(
      { telegram_id: chatId },
      { language: lang, telegram_id: chatId },
      { upsert: true, new: true }
    );

    // Acknowledge the callback query
    bot.answerCallbackQuery(callbackQuery.id);

    // Proceed with the registration flow
    bot.sendMessage(chatId, i18n.__('welcome'));

    // Ask for name with suggestion
    const user = callbackQuery.from;
    let suggestedName = user.first_name || '';
    if (user.last_name) {
      suggestedName += ` ${user.last_name}`;
    }
    suggestedName = cleanUsername(suggestedName.trim());

    // Store the suggested name temporarily or update user model
    await User.findOneAndUpdate({ telegram_id: chatId }, { display_name: suggestedName, registration_step: 'name_verification' });

    const nameOpts = {
      reply_markup: {
        inline_keyboard: [
          [
            { text: i18n.__('use_this_name', { name: suggestedName }), callback_data: 'use_suggested_name' },
            { text: i18n.__('edit_name'), callback_data: 'edit_name' },
          ],
        ],
      },
    };
    bot.sendMessage(chatId, i18n.__('name_suggestion'), nameOpts);
  } else if (data === 'use_suggested_name') {
    // User accepted the suggested name, move to the next step
    bot.answerCallbackQuery(callbackQuery.id);
    askForPhoneNumber(chatId);
  } else if (data === 'edit_name') {
    // User wants to edit the name
    bot.answerCallbackQuery(callbackQuery.id);
    bot.sendMessage(chatId, i18n.__('enter_your_name_manually'));
    // The bot will now wait for the user's text message
  } else if (data.startsWith('set_location_')) {
    const location = data.split('_')[2];
    const chatId = callbackQuery.message.chat.id;

    await User.findOneAndUpdate({ telegram_id: chatId }, { location: location, registration_step: 'discovery_source_request' });

    bot.answerCallbackQuery(callbackQuery.id);

    // Proceed to the next step
    askForDiscoverySource(chatId);
  } else if (data.startsWith('set_discovery_')) {
    const source = data.split('_')[2];
    const chatId = callbackQuery.message.chat.id;

    await User.findOneAndUpdate({ telegram_id: chatId }, { discoverySource: source, registration_step: 'completed' });

    bot.answerCallbackQuery(callbackQuery.id);

    // Onboarding complete, show confirmation
    showConfirmation(chatId);
  } else if (data === 'edit_registration') {
    const chatId = callbackQuery.message.chat.id;
    bot.answerCallbackQuery(callbackQuery.id);

    const editOpts = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: i18n.__('edit_name'), callback_data: 'edit_field_name' },
                    { text: i18n.__('edit_phone'), callback_data: 'edit_field_phone' },
                ],
                [
                    { text: i18n.__('edit_location'), callback_data: 'edit_field_location' },
                    { text: i18n.__('edit_discovery'), callback_data: 'edit_field_discovery' },
                ],
            ],
        },
    };
    bot.sendMessage(chatId, i18n.__('what_to_edit'), editOpts);
  } else if (data === 'confirm_registration') {
    const chatId = callbackQuery.message.chat.id;
    bot.answerCallbackQuery(callbackQuery.id);

    // Award Mi-Coins
    const user = await User.findOneAndUpdate({ telegram_id: chatId }, { miCoins: 100, registration_step: 'complete' }, { new: true });

    // Upsert user data to SheetDB
    const sheetDbService = require('./services/sheetDbService');
    sheetDbService.upsertUser(user);

    // Handle referral award
    if (user.referredByCode) {
        const referrer = await User.findOne({ referralCode: user.referredByCode });
        if (referrer) {
            referrer.miCoins += 200; // Award 200 Mi-Coins to the referrer
            await referrer.save();
            bot.sendMessage(referrer.telegram_id, `🎉 You have received 200 Mi-Coins for referring a new user! 🎉`);

            // Also link the new user to the referrer
            await User.findOneAndUpdate({ telegram_id: chatId }, { referredBy: referrer._id });
        }
    }

    bot.sendMessage(chatId, '🎉 Congratulations! You have received 100 Mi-Coins! 🎉');

    // Send a sticker
    bot.sendSticker(chatId, 'https://www.gstatic.com/webp/gallery/1.webp');

  } else if (data.startsWith('edit_field_')) {
    const field = data.split('_')[2];
    const chatId = callbackQuery.message.chat.id;

    bot.answerCallbackQuery(callbackQuery.id);

    switch (field) {
        case 'name':
            bot.sendMessage(chatId, i18n.__('enter_your_name_manually'));
            User.findOneAndUpdate({ telegram_id: chatId }, { registration_step: 'name_verification' }).exec();
            break;
        case 'phone':
            askForPhoneNumber(chatId);
            User.findOneAndUpdate({ telegram_id: chatId }, { registration_step: 'phone_request' }).exec();
            break;
        case 'location':
            askForLocation(chatId);
            User.findOneAndUpdate({ telegram_id: chatId }, { registration_step: 'location_request' }).exec();
            break;
        case 'discovery':
            askForDiscoverySource(chatId);
            User.findOneAndUpdate({ telegram_id: chatId }, { registration_step: 'discovery_source_request' }).exec();
            break;
    }
  }
});

// Function to show the confirmation screen
async function showConfirmation(chatId) {
    const user = await User.findOne({ telegram_id: chatId });

    const confirmationMessage = `
    Please confirm your details:
    Name: ${user.display_name}
    Phone: ${user.phoneNumber}
    Location: ${user.location}
    Discovery Source: ${user.discoverySource}
    `;

    const confirmationOpts = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: i18n.__('confirm_details'), callback_data: 'confirm_registration' },
                    { text: i18n.__('edit_details'), callback_data: 'edit_registration' },
                ],
            ],
        },
    };

    bot.sendMessage(chatId, confirmationMessage, confirmationOpts);
}

// Function to ask for discovery source
function askForDiscoverySource(chatId) {
    const discoveryOpts = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: i18n.__('store_visit'), callback_data: 'set_discovery_store' },
                    { text: i18n.__('instagram'), callback_data: 'set_discovery_instagram' },
                ],
                [
                    { text: i18n.__('friend'), callback_data: 'set_discovery_friend' },
                    { text: i18n.__('other'), callback_data: 'set_discovery_other' },
                ],
            ],
        },
    };
    bot.sendMessage(chatId, i18n.__('discovery_request'), discoveryOpts);
}

// Function to ask for phone number
function askForPhoneNumber(chatId) {
    const phoneOpts = {
        reply_markup: {
            keyboard: [
                [{ text: i18n.__('share_phone_number'), request_contact: true }],
            ],
            resize_keyboard: true,
            one_time_keyboard: true,
        },
    };
    bot.sendMessage(chatId, i18n.__('phone_request'), phoneOpts);
}

// Handle text messages for manual name entry
bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const user = await User.findOne({ telegram_id: chatId });

    if (user && user.registration_step === 'name_verification') {
        // This is where the user's manually entered name is processed
        const manualName = msg.text;

        await User.findOneAndUpdate({ telegram_id: chatId }, { display_name: manualName, registration_step: 'phone_request' });

        // Ask for phone number
        askForPhoneNumber(chatId);
    }
});

// Handle contact sharing
bot.on('contact', async (msg) => {
    const chatId = msg.chat.id;
    const user = await User.findOne({ telegram_id: chatId });

    if (user && user.registration_step === 'phone_request') {
        const phoneNumber = msg.contact.phone_number;

        await User.findOneAndUpdate({ telegram_id: chatId }, { phoneNumber: phoneNumber, registration_step: 'location_request' });

        // Remove the custom keyboard
        bot.sendMessage(chatId, 'Thank you!', { reply_markup: { remove_keyboard: true } });

        // Proceed to the next step
        askForLocation(chatId);
    }
});


// Function to ask for location
function askForLocation(chatId) {
    const locationOpts = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: i18n.__('tashkent'), callback_data: 'set_location_tashkent' },
                    { text: i18n.__('samarkand'), callback_data: 'set_location_samarkand' },
                ],
                [
                    { text: i18n.__('fergana'), callback_data: 'set_location_fergana' },
                    { text: i18n.__('other'), callback_data: 'set_location_other' },
                ],
            ],
        },
    };
    bot.sendMessage(chatId, i18n.__('location_request'), locationOpts);
}

// Handler for the /profile command
bot.onText(/\/profile/, async (msg) => {
    const chatId = msg.chat.id;
    showConfirmation(chatId);
});

// Handler for the /referral command
bot.onText(/\/referral/, async (msg) => {
    const chatId = msg.chat.id;
    const user = await User.findOne({ telegram_id: chatId });

    if (user && user.referralCode) {
        const referralLink = `https://t.me/${bot.options.username}?start=${user.referralCode}`;
        const referralMessage = `🎉 Invite a friend and get 200 Mi-Coins! 🎉\n\nYour referral link: ${referralLink}`;
        bot.sendMessage(chatId, referralMessage);
    } else {
        bot.sendMessage(chatId, 'You do not have a referral code yet. Please complete the registration first.');
    }
});

// Helper function to clean up usernames
function cleanUsername(name) {
    // Capitalize the first letter of each word
    return name.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
}

// Function to ask for phone number (with manual entry fallback)
function askForPhoneNumber(chatId) {
    const phoneOpts = {
        reply_markup: {
            keyboard: [
                [{ text: i18n.__('share_phone_number'), request_contact: true }],
                [{ text: i18n.__('type_phone_manually') }],
            ],
            resize_keyboard: true,
            one_time_keyboard: true,
        },
    };
    bot.sendMessage(chatId, i18n.__('phone_request'), phoneOpts);
}

// Function to ask for location (with share location button)
function askForLocation(chatId) {
    const locationOpts = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: i18n.__('tashkent'), callback_data: 'set_location_tashkent' },
                    { text: i18n.__('samarkand'), callback_data: 'set_location_samarkand' },
                ],
                [
                    { text: i18n.__('fergana'), callback_data: 'set_location_fergana' },
                    { text: i18n.__('other'), callback_data: 'set_location_other' },
                ],
                [
                    { text: i18n.__('share_location'), callback_data: 'share_location' }
                ]
            ],
        },
    };
    bot.sendMessage(chatId, i18n.__('location_request'), locationOpts);
}

module.exports = bot;
