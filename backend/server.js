const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const connectDB = require("./config/db");

dotenv.config();
connectDB();

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/groups", require("./routes/groupRoutes"));       // NEW
app.use("/api/expenses", require("./routes/expenseRoutes"));   // NEW
app.use("/api/balances", require("./routes/balanceRoutes"));   // NEW

app.get("/", (req, res) => {
  res.json({ message: "Expense Splitter API is running" });
});

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});