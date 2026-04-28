const express = require("express");
const router = express.Router();
const {
  getGroupBalances,
  getSimplifiedTransactions,
} = require("../controllers/balanceController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.get("/group/:groupId", getGroupBalances);
router.get("/simplify/:groupId", getSimplifiedTransactions); // ← NEW

module.exports = router;