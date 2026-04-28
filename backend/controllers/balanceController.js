const Expense = require("../models/Expense");
const Group = require("../models/Group");
const { simplifyDebts } = require("../utils/debtSimplifier");

// GET /api/balances/group/:groupId  (keep existing one)
const getGroupBalances = async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId).populate(
      "members.user",
      "name email"
    );

    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    const expenses = await Expense.find({ groupId: req.params.groupId });

    const balanceMap = {};
    group.members.forEach((m) => {
      balanceMap[m.user._id.toString()] = 0;
    });

    expenses.forEach((expense) => {
      const payerId = expense.paidBy.toString();
      if (balanceMap[payerId] !== undefined) {
        balanceMap[payerId] += expense.totalAmount;
      }
      expense.splitAmong.forEach((split) => {
        const userId = split.user.toString();
        if (balanceMap[userId] !== undefined) {
          balanceMap[userId] -= split.amount;
        }
      });
    });

    const balances = group.members.map((m) => ({
      user: {
        id: m.user._id,
        name: m.user.name,
        email: m.user.email,
      },
      netBalance: parseFloat(balanceMap[m.user._id.toString()].toFixed(2)),
    }));

    res.status(200).json({ balances });
  } catch (error) {
    res.status(500).json({ message: "Failed to calculate balances", error: error.message });
  }
};

// GET /api/balances/simplify/:groupId  ← NEW
// Returns the minimum transactions needed to settle all debts
const getSimplifiedTransactions = async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId).populate(
      "members.user",
      "name email"
    );

    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    // Fetch expenses with populated user references
    const expenses = await Expense.find({ groupId: req.params.groupId })
      .populate("paidBy", "name email")
      .populate("splitAmong.user", "name email");

    if (expenses.length === 0) {
      return res.status(200).json({ transactions: [] });
    }

    // Run the algorithm
    const simplifiedTransactions = simplifyDebts(expenses);

    // Map userId back to user details for readable response
    const memberMap = {};
    group.members.forEach((m) => {
      memberMap[m.user._id.toString()] = {
        id: m.user._id,
        name: m.user.name,
        email: m.user.email,
      };
    });

    // Attach user names to each transaction
    const readable = simplifiedTransactions.map((txn) => ({
      from: memberMap[txn.from] || { id: txn.from, name: "Unknown" },
      to: memberMap[txn.to] || { id: txn.to, name: "Unknown" },
      amount: txn.amount,
    }));

    res.status(200).json({
      totalTransactions: readable.length,
      transactions: readable,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to simplify debts",
      error: error.message,
    });
  }
};

module.exports = { getGroupBalances, getSimplifiedTransactions };