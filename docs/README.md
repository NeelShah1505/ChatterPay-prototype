# ChatterPay Documentation

## Overview

ChatterPay is a prototype application that enables users to send and receive Aptos cryptocurrency through WhatsApp. By leveraging Twilio's WhatsApp API and the Aptos blockchain, ChatterPay provides a seamless experience for managing digital assets directly from a messaging platform.

## Features

- **Wallet Creation**: Users can create a new Aptos wallet simply by sending a message.
- **Balance Inquiry**: Users can check their Aptos balance with a simple command.
- **Transaction Sending**: Users can send Aptos to other users via their phone number or Aptos address.
- **Transaction History**: Users can view their recent transactions.

## Getting Started

### Prerequisites

- Node.js installed on your machine.
- A Twilio account with access to the WhatsApp Sandbox or WhatsApp Business API.
- An Aptos testnet wallet and faucet access.

### Setup Instructions

1. **Clone the Repository**:
   ```
   git clone https://github.com/yourusername/chatterpay.git
   cd chatterpay
   ```

2. **Backend Setup**:
   - Navigate to the `backend` directory.
   - Install dependencies:
     ```
     npm install
     ```
   - Create a `.env` file based on the `.env.example` file and fill in your Twilio and Aptos credentials.
   - Start the backend server:
     ```
     npm start
     ```

3. **Frontend Setup**:
   - Navigate to the `frontend` directory.
   - Install dependencies:
     ```
     npm install
     ```
   - Start the frontend application:
     ```
     npm start
     ```

4. **Webhook Configuration**:
   - Use Ngrok to expose your local server to the internet:
     ```
     ngrok http 3000
     ```
   - Update your Twilio webhook settings to point to the Ngrok URL.

## Usage

- To create a wallet, send the message: `create wallet`.
- To check your balance, send: `balance`.
- To send Aptos, use the command: `send <amount> apt to <phone|address>`.
- To view your transaction history, send: `history`.

## Contributing

Contributions are welcome! Please submit a pull request or open an issue for any enhancements or bug fixes.

## License

This project is licensed under the MIT License. See the LICENSE file for details.