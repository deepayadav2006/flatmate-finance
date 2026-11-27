# ClearLedger — Full-Stack Expense & Budget Manager

A full-stack personal finance and expense management web application built with Node.js, Express.js, MongoDB (Mongoose), JWT authentication, and Chart.js.

## Features

- **Authentication & Account Isolation**:
  - Blue-and-white Login, Signup, and Forgot/Reset Password pages.
  - Password hashing with `bcryptjs`.
  - Stateless JWT sessions stored in `HttpOnly` cookies.
  - Protected dashboard and API routes — each user sees only their own transactions and budgets.
- **Real-Time Database Calculations**: Total balance, monthly income, monthly expenses, remaining budget, category breakdowns, and monthly cashflow history are all computed from MongoDB records.
- **Monthly Budget & Category Limits**: Configure monthly spending caps and per-category limits with live progress bars and over-budget alerts.
- **Interactive Analytics**: Monthly income vs. expenses bar chart and category expense doughnut chart.
- **Transaction Management**: Add, edit, and delete income or expense entries with backend validation.
- **Search & Filtering**: Search by description/category, filter by type, category, date range, and sort order.
- **CSV Export**: Download filtered transactions directly as a `.csv` file from `/api/transactions/export`.
- **Light & Dark Mode**: Warm off-white light theme and slate-navy dark theme.

## Tech Stack

- **Backend**: Node.js, Express.js, bcryptjs, jsonwebtoken, cookie-parser
- **Database**: MongoDB with Mongoose
- **Frontend**: HTML5, CSS3, Vanilla JavaScript, Chart.js

## Setup & Installation

1. **Install dependencies**:
   ```bash
   cd ExpenseManager
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and update values as needed:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/expense_manager
   JWT_SECRET=replace_with_a_long_random_secret_string
   JWT_EXPIRES_IN=7d
   NODE_ENV=development
   ```

3. **Seed a demo account & sample data (optional)**:
   ```bash
   npm run seed
   ```

4. **Start the application**:
   ```bash
   npm start
   ```
   Open `http://localhost:5000` in your browser (unauthenticated requests redirect to `/login`).
