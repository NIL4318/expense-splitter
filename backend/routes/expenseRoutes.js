const express = require("express");
const router = express.Router();
const {
  addExpense,
  getGroupExpenses,
  deleteExpense,
} = require("../controllers/expenseController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.post("/", addExpense);
router.get("/group/:groupId", getGroupExpenses);
router.delete("/:id", deleteExpense);

module.exports = router;