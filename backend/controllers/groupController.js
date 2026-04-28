const Group = require("../models/Group");
const User = require("../models/User");

// POST /api/groups
// Create a new group — creator is auto-added as first member
const createGroup = async (req, res) => {
  try {
    const { name, description } = req.body;

    const group = await Group.create({
      name,
      description,
      createdBy: req.user._id,
      members: [{ user: req.user._id }], // Creator joins automatically
    });

    res.status(201).json({ group });
  } catch (error) {
    res.status(500).json({ message: "Failed to create group", error: error.message });
  }
};

// GET /api/groups
// Get all groups the logged-in user is part of
const getMyGroups = async (req, res) => {
  try {
    const groups = await Group.find({
      "members.user": req.user._id,
    })
      .populate("createdBy", "name email")
      .populate("members.user", "name email");

    res.status(200).json({ groups });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch groups", error: error.message });
  }
};

// GET /api/groups/:id
// Get a single group's details + members
const getGroupById = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate("createdBy", "name email")
      .populate("members.user", "name email");

    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    // Only members can view the group
    const isMember = group.members.some(
      (m) => m.user._id.toString() === req.user._id.toString()
    );
    if (!isMember) {
      return res.status(403).json({ message: "Access denied — not a member" });
    }

    res.status(200).json({ group });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch group", error: error.message });
  }
};

// POST /api/groups/:id/invite
// Add a member to a group by their email
const inviteMember = async (req, res) => {
  try {
    const { email } = req.body;

    const group = await Group.findById(req.params.id);
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    // Only group creator can invite
    if (group.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only the group creator can invite members" });
    }

    // Find the user being invited
    const invitedUser = await User.findOne({ email });
    if (!invitedUser) {
      return res.status(404).json({ message: "No user found with that email" });
    }

    // Prevent duplicate membership
    const alreadyMember = group.members.some(
      (m) => m.user.toString() === invitedUser._id.toString()
    );
    if (alreadyMember) {
      return res.status(400).json({ message: "User is already in this group" });
    }

    group.members.push({ user: invitedUser._id });
    await group.save();

    res.status(200).json({ message: "Member added successfully", group });
  } catch (error) {
    res.status(500).json({ message: "Failed to invite member", error: error.message });
  }
};

module.exports = { createGroup, getMyGroups, getGroupById, inviteMember };