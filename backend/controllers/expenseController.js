const Expense = require("../models/Expense");
const Group = require("../models/Group");

// POST /api/expenses
// Add an expense to a group
const addExpense = async (req, res) => {
  try {
    const { groupId, description, totalAmount, splitType, customSplits } = req.body;

    // Verify the group exists and requester is a member
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    const isMember = group.members.some(
      (m) => m.user.toString() === req.user._id.toString()
    );
    if (!isMember) {
      return res.status(403).json({ message: "You are not a member of this group" });
    }

    let splitAmong = [];

    if (splitType === "equal") {
      // Divide equally among all group members
      const memberCount = group.members.length;
      const sharePerPerson = parseFloat((totalAmount / memberCount).toFixed(2));

      splitAmong = group.members.map((m) => ({
        user: m.user,
        amount: sharePerPerson,
      }));

    } else if (splitType === "custom") {
      // Caller provides { userId, amount } pairs
      if (!customSplits || customSplits.length === 0) {
        return res.status(400).json({ message: "Custom splits are required" });
      }

      // Sanity check: custom amounts should sum to totalAmount
      const splitTotal = customSplits.reduce((sum, s) => sum + s.amount, 0);
      if (Math.abs(splitTotal - totalAmount) > 0.01) {
        return res.status(400).json({
          message: `Custom split amounts (${splitTotal}) don't match total (${totalAmount})`,
        });
      }

      splitAmong = customSplits.map((s) => ({
        user: s.userId,
        amount: s.amount,
      }));
    }

    const expense = await Expense.create({
      groupId,
      description,
      totalAmount,
      paidBy: req.user._id,
      splitType,
      splitAmong,
    });

    // Populate for a clean response
    const populated = await expense.populate([
      { path: "paidBy", select: "name email" },
      { path: "splitAmong.user", select: "name email" },
    ]);

    res.status(201).json({ expense: populated });
  } catch (error) {
    res.status(500).json({ message: "Failed to add expense", error: error.message });
  }
};

// GET /api/expenses/group/:groupId
// Get all expenses for a group
const getGroupExpenses = async (req, res) => {
  try {
    const expenses = await Expense.find({ groupId: req.params.groupId })
      .populate("paidBy", "name email")
      .populate("splitAmong.user", "name email")
      .sort({ createdAt: -1 }); // Newest first

    res.status(200).json({ expenses });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch expenses", error: error.message });
  }
};

// DELETE /api/expenses/:id
// Remove an expense (only the person who added it can delete)
const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ message: "Expense not found" });
    }

    if (expense.paidBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the payer can delete this expense" });
    }

    await expense.deleteOne();
    res.status(200).json({ message: "Expense deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete expense", error: error.message });
  }
};

module.exports = { addExpense, getGroupExpenses, deleteExpense };