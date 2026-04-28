const express = require("express");
const router = express.Router();
const {
  createGroup,
  getMyGroups,
  getGroupById,
  inviteMember,
} = require("../controllers/groupController");
const { protect } = require("../middleware/authMiddleware");

// All group routes are protected
router.use(protect);

router.post("/", createGroup);
router.get("/", getMyGroups);
router.get("/:id", getGroupById);
router.post("/:id/invite", inviteMember);

module.exports = router;