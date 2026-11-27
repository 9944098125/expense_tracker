# Expense Tracker API

Node.js + TypeScript + Express + MongoDB backend for team expense tracking and monthly spend summaries.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure `.env` (defaults to local MongoDB):
   ```env
   PORT=4000
   MONGODB_URI=mongodb://127.0.0.1:27017
   MONGODB_DB=expense_tracker
   ```

3. Seed the `expenses` collection:
   ```bash
   npm run seed
   ```
   *(Or import `seed-data/expenses.json` directly in MongoDB Compass.)*

4. Start the API in dev mode:
   ```bash
   npm run dev
   ```

## Endpoints

- `GET /health` — Server and MongoDB ping check
- `GET /api/expenses` — List expenses (`?category=`, `?status=`, `?userId=`, `?limit=`)
- `GET /api/expenses/summary?month=2026-11` — Monthly category breakdown
- `GET /api/expenses/:id` — Fetch single expense
- `POST /api/expenses` — Create expense
- `PATCH /api/expenses/:id/status` — Update approval/reimbursement status
