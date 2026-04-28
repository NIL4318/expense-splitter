/**
 * Debt Simplification Engine
 * Uses the Min-Cash-Flow greedy algorithm to minimize transactions.
 *
 * Input:  Array of { from: userId, to: userId, amount: number }
 * Output: Array of { from: userId, to: userId, amount: number }
 *         (minimized set of transactions)
 */

/**
 * Step 1 — Convert raw transactions into a net balance map
 * Positive = this person is owed money (creditor)
 * Negative = this person owes money (debtor)
 *
 * Example:
 * A paid 300, split among A, B, C equally (100 each)
 * → A: +200, B: -100, C: -100
 */
const buildNetBalances = (transactions) => {
  const balanceMap = {};

  transactions.forEach(({ from, to, amount }) => {
    if (!balanceMap[from]) balanceMap[from] = 0;
    if (!balanceMap[to]) balanceMap[to] = 0;

    balanceMap[from] -= amount; // 'from' owes money
    balanceMap[to] += amount;   // 'to' is owed money
  });

  return balanceMap;
};

/**
 * Step 2 — Core greedy algorithm
 * Repeatedly settles the max debtor with the max creditor
 * until all balances are zero
 */
const minCashFlow = (balanceMap) => {
  const result = [];

  // Convert map to array for easier manipulation
  // Filter out anyone with 0 balance — already settled
  const balances = Object.entries(balanceMap)
    .map(([userId, amount]) => ({ userId, amount }))
    .filter((b) => Math.abs(b.amount) > 0.01); // ignore floating point noise

  const settle = (balances) => {
    // Base case — everyone is settled
    if (balances.length === 0) return;

    // Sort: most negative first (biggest debtor), most positive last (biggest creditor)
    balances.sort((a, b) => a.amount - b.amount);

    const debtor = balances[0];   // owes the most (most negative)
    const creditor = balances[balances.length - 1]; // owed the most (most positive)

    // Settle as much as possible in one transaction
    const settlementAmount = Math.min(
      Math.abs(debtor.amount),
      creditor.amount
    );

    // Record this transaction
    result.push({
      from: debtor.userId,
      to: creditor.userId,
      amount: parseFloat(settlementAmount.toFixed(2)),
    });

    // Update balances after settlement
    debtor.amount += settlementAmount;
    creditor.amount -= settlementAmount;

    // Remove settled people (balance = 0) and recurse
    const remaining = balances.filter((b) => Math.abs(b.amount) > 0.01);
    settle(remaining);
  };

  settle(balances);
  return result;
};

/**
 * Main export — takes raw expense data and returns minimized transactions
 *
 * @param {Array} expenses - Array of Expense documents from MongoDB
 * @returns {Array} - Minimized list of { from, to, amount }
 */
const simplifyDebts = (expenses) => {
  // Build raw transactions from expenses
  // Each splitAmong entry = "this person owes paidBy their share"
  const rawTransactions = [];

  expenses.forEach((expense) => {
    expense.splitAmong.forEach((split) => {
      const owerId = split.user._id
        ? split.user._id.toString()
        : split.user.toString();

      const payerId = expense.paidBy._id
        ? expense.paidBy._id.toString()
        : expense.paidBy.toString();

      // Don't add a transaction if payer owes themselves
      if (owerId === payerId) return;

      rawTransactions.push({
        from: owerId,   // person who owes
        to: payerId,    // person who paid
        amount: split.amount,
      });
    });
  });

  // Build net balance map from all raw transactions
  const netBalances = buildNetBalances(rawTransactions);

  // Run the greedy algorithm
  const simplifiedTransactions = minCashFlow(netBalances);

  return simplifiedTransactions;
};

module.exports = { simplifyDebts };