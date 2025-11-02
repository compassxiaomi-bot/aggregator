# Xiaomi Retail Bot

This is a Telegram bot that automates customer registration, CRM, promos, and a Mi-Coins loyalty program for a Xiaomi retail store.

## Features

-   **User Registration:** A seamless, multi-language registration flow that captures user details with smart suggestions and a confirmation/correction process.
-   **Referral System:** A referral program that rewards users with Mi-Coins for inviting their friends.
-   **CRM:** A simple CRM that stores and manages customer profiles, purchase history, and tags.
-   **Mi-Coins Loyalty Program:** A loyalty program where users can earn and redeem Mi-Coins for discounts and other rewards.
-   **Admin Panel:** A web-based admin panel for viewing customer data, managing campaigns, and adjusting Mi-Coin balances.
-   **SheetDB Integration:** User data is automatically synced to a Google Sheet for easy viewing and management.

## Getting Started

### Prerequisites

-   Node.js and npm
-   MongoDB
-   A Telegram Bot Token
-   A SheetDB API Endpoint

### Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/your-username/xiaomi-retail-bot.git
    ```
2.  Install the backend dependencies:
    ```bash
    cd xiaomi-retail-bot/backend
    npm install
    ```

### Configuration

1.  Create a `.env` file in the `backend` directory and add the following environment variables:
    ```
    TELEGRAM_BOT_TOKEN=YOUR_TELEGRAM_BOT_TOKEN
    SHEETDB_API_ENDPOINT=YOUR_SHEETDB_API_ENDPOINT
    ```
2.  Make sure your MongoDB server is running.

### Running the Application

1.  Start the backend server:
    ```bash
    node backend/server.js
    ```
2.  The bot should now be running and connected to your Telegram account.

### Running the Tests

1.  To run the integration tests, use the following command:
    ```bash
    npm test --prefix backend
    ```

## Project Structure

-   `backend/`: The Node.js backend for the Telegram bot and API.
    -   `locales/`: Language files for multi-language support.
    -   `models/`: Mongoose schemas for the database.
    -   `routes/`: API routes for the admin panel and other services.
    -   `services/`: Services for interacting with external APIs (SheetDB, etc.).
    -   `test/`: Integration tests for the backend.
-   `frontend/`: The frontend for the admin panel.
-   `database/`: Database configuration and migration files.

## Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.
