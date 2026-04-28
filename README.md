# 💸 SplitEase — Advanced Expense Splitting Engine

A full-stack web app that simplifies group debts using graph algorithms
and minimizes the number of transactions required to settle balances.

## Tech Stack
- **Frontend**: React + Vite + CSS
- **Backend**: Node.js + Express
- **Database**: MongoDB (Mongoose)
- **Auth**: JWT

## Core Algorithm
Implements the **Min-Cash-Flow greedy algorithm** to reduce N×(N-1)
possible transactions down to at most N-1 transactions.

For example — 4 people, 8 expenses → only **3 transactions** needed to settle all debts.

## Features
- User Authentication (Signup/Login)
- Create Groups & Invite Members
- Add Expenses (equal split)
- Real-time Net Balance Tracking
- Debt Simplification Engine
- Clean Dashboard UI

## Run Locally

### Backend
cd backend
npm install
# Add .env with MONGO_URI, JWT_SECRET, PORT
npm run dev

### Frontend
cd frontend
npm install
npm run dev

## Project Structure
expense-splitter/
├── backend/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   └── utils/debtSimplifier.js   ← Core algorithm
└── frontend/
    └── src/
        ├── pages/
        ├── components/
        ├── context/
        └── api/