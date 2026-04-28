const express = require("express");
const router = express.Router();
const { signup, login, getMe } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

// ❌ Make sure you do NOT have router.use(protect) here

router.post("/signup", signup);   // public
router.post("/login", login);     // public
router.get("/me", protect, getMe); // only this one is protected

module.exports = router;