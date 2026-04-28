/**
 * Seed Script — Realistic Test Data
 * Run with: node utils/seedData.js
 * 
 * Creates 4 users, 3 groups, and realistic expenses
 * then prints simplified settlements for each group
 */

require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Group = require("../models/Group");
const Expense = require("../models/Expense");

const MONGO_URI = process.env.MONGO_URI;

// ─── Realistic Users ──────────────────────────────────────────
const usersData = [
  { name: "Arjun Sharma",  email: "arjun@splitease.com",  password: "password123" },
  { name: "Priya Mehta",   email: "priya@splitease.com",  password: "password123" },
  { name: "Rohan Verma",   email: "rohan@splitease.com",  password: "password123" },
  { name: "Sneha Patil",   email: "sneha@splitease.com",  password: "password123" },
];

// ─── Groups ───────────────────────────────────────────────────
const groupsData = [
  {
    name: "Goa Trip 🏖️",
    description: "4 days, 3 nights — April 2025",
  },
  {
    name: "Flat 4B Expenses 🏠",
    description: "Monthly shared expenses",
  },
  {
    name: "Office Lunch Group 🍱",
    description: "Daily lunch and snack splits",
  },
];

// ─── Expenses per group ───────────────────────────────────────
// paidByIndex = index in the users array (0=Arjun, 1=Priya, etc.)
const goaExpenses = [
  { description: "Hotel booking",    amount: 4800, paidByIndex: 0 },
  { description: "Cab from airport", amount: 650,  paidByIndex: 1 },
  { description: "Beach shack dinner", amount: 1200, paidByIndex: 2 },
  { description: "Water sports",     amount: 2000, paidByIndex: 3 },
  { description: "Breakfast day 2",  amount: 480,  paidByIndex: 0 },
  { description: "Scooter rental",   amount: 900,  paidByIndex: 1 },
  { description: "Souvenirs",        amount: 600,  paidByIndex: 2 },
  { description: "Return cab",       amount: 720,  paidByIndex: 3 },
];

const flatExpenses = [
  { description: "Electricity bill",  amount: 1840, paidByIndex: 0 },
  { description: "Wi-Fi bill",        amount: 799,  paidByIndex: 1 },
  { description: "Groceries — week 1", amount: 1250, paidByIndex: 2 },
  { description: "Water can supply",  amount: 180,  paidByIndex: 3 },
  { description: "Groceries — week 2", amount: 980, paidByIndex: 0 },
  { description: "Cleaning supplies", amount: 320,  paidByIndex: 1 },
  { description: "Gas cylinder",      amount: 940,  paidByIndex: 2 },
];

const lunchExpenses = [
  { description: "Monday lunch — Biryani",   amount: 560, paidByIndex: 0 },
  { description: "Tuesday lunch — Thali",    amount: 480, paidByIndex: 1 },
  { description: "Wednesday snacks",         amount: 220, paidByIndex: 2 },
  { description: "Thursday lunch — Chinese", amount: 640, paidByIndex: 3 },
  { description: "Friday treat",             amount: 1200, paidByIndex: 0 },
  { description: "Evening chai & snacks",    amount: 180, paidByIndex: 1 },
];

// ─── Helpers ──────────────────────────────────────────────────

const buildEqualSplit = (members, amount) => {
  const share = parseFloat((amount / members.length).toFixed(2));
  return members.map((m) => ({
    user: m.user,
    amount: share,
  }));
};

const createExpensesForGroup = async (group, expenseList, users) => {
  const members = group.members; // [{ user: ObjectId }]

  for (const item of expenseList) {
    const payer = users[item.paidByIndex];

    await Expense.create({
      groupId: group._id,
      description: item.description,
      totalAmount: item.amount,
      paidBy: payer._id,
      splitType: "equal",
      splitAmong: buildEqualSplit(members, item.amount),
    });
  }
};

// ─── Main Seed Function ───────────────────────────────────────

const seed = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to MongoDB");

    // ── Wipe existing seed data (by email) ──
    console.log("\nCleaning old seed data...");
    const seedEmails = usersData.map((u) => u.email);
    const oldUsers = await User.find({ email: { $in: seedEmails } });
    const oldUserIds = oldUsers.map((u) => u._id);

    // Delete groups created by seed users
    const oldGroups = await Group.find({ createdBy: { $in: oldUserIds } });
    const oldGroupIds = oldGroups.map((g) => g._id);

    await Expense.deleteMany({ groupId: { $in: oldGroupIds } });
    await Group.deleteMany({ _id: { $in: oldGroupIds } });
    await User.deleteMany({ email: { $in: seedEmails } });

    console.log("Old seed data removed");

    // ── Create Users ──
    console.log("\nCreating users...");
    const hashedUsers = await Promise.all(
      usersData.map(async (u) => ({
        name: u.name,
        email: u.email,
        password: await bcrypt.hash(u.password, 12),
      }))
    );

    // Use insertMany to skip the pre-save hook (we hashed manually)
    const users = await User.insertMany(hashedUsers);
    users.forEach((u) => console.log(`  ✓ ${u.name} (${u.email})`));

    // ── Create Groups + Add All 4 Members ──
    console.log("\nCreating groups...");

    // GOA TRIP — all 4 members
    const goaGroup = await Group.create({
      name: groupsData[0].name,
      description: groupsData[0].description,
      createdBy: users[0]._id,
      members: users.map((u) => ({ user: u._id })),
    });
    console.log(`  ✓ ${goaGroup.name}`);

    // FLAT GROUP — all 4 members
    const flatGroup = await Group.create({
      name: groupsData[1].name,
      description: groupsData[1].description,
      createdBy: users[1]._id,
      members: users.map((u) => ({ user: u._id })),
    });
    console.log(`  ✓ ${flatGroup.name}`);

    // LUNCH GROUP — only 3 members (Arjun, Priya, Rohan)
    const lunchGroup = await Group.create({
      name: groupsData[2].name,
      description: groupsData[2].description,
      createdBy: users[0]._id,
      members: [users[0], users[1], users[2]].map((u) => ({ user: u._id })),
    });
    console.log(`  ✓ ${lunchGroup.name}`);

    // ── Create Expenses ──
    console.log("\nAdding expenses...");

    await createExpensesForGroup(goaGroup, goaExpenses, users);
    console.log(`  ✓ ${goaExpenses.length} expenses added to ${goaGroup.name}`);

    await createExpensesForGroup(flatGroup, flatExpenses, users);
    console.log(`  ✓ ${flatExpenses.length} expenses added to ${flatGroup.name}`);

    await createExpensesForGroup(lunchGroup, lunchExpenses, users);
    console.log(`  ✓ ${lunchExpenses.length} expenses added to ${lunchGroup.name}`);

    // ── Print Summary ──
    console.log("\n" + "─".repeat(50));
    console.log("SEED COMPLETE — LOGIN WITH ANY OF THESE ACCOUNTS:");
    console.log("─".repeat(50));
    usersData.forEach((u) => {
      console.log(`  Email   : ${u.email}`);
      console.log(`  Password: ${u.password}`);
      console.log("");
    });

    console.log("─".repeat(50));
    console.log("GROUPS CREATED:");
    console.log(`  • ${goaGroup.name}  — 4 members, ${goaExpenses.length} expenses`);
    console.log(`  • ${flatGroup.name} — 4 members, ${flatExpenses.length} expenses`);
    console.log(`  • ${lunchGroup.name} — 3 members, ${lunchExpenses.length} expenses`);
    console.log("─".repeat(50));

    await mongoose.disconnect();
    console.log("\nDone. Database seeded successfully ✓");
    process.exit(0);

  } catch (error) {
    console.error("\nSeed failed:", error.message);
    process.exit(1);
  }
};

seed();