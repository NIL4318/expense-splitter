import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import { SkeletonRow } from "../components/Skeleton";
import "./GroupDetail.css";

const GroupDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [balances, setBalances] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [newExpense, setNewExpense] = useState({
    description: "",
    totalAmount: "",
    splitType: "equal",
  });

  const [alert, setAlert] = useState(null); // { type, message }
  const [submitting, setSubmitting] = useState(false);

  const showAlert = (type, message) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 3500);
  };

  const fetchAll = async () => {
    try {
      const [groupRes, expenseRes, txnRes, balanceRes] = await Promise.all([
        api.get(`/groups/${id}`),
        api.get(`/expenses/group/${id}`),
        api.get(`/balances/simplify/${id}`),
        api.get(`/balances/group/${id}`),
      ]);
      setGroup(groupRes.data.group);
      setExpenses(expenseRes.data.expenses);
      setTransactions(txnRes.data.transactions);
      setBalances(balanceRes.data.balances);
    } catch (err) {
      showAlert("error", "Failed to load group data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, [id]);

  const handleAddExpense = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/expenses", {
        groupId: id,
        description: newExpense.description,
        totalAmount: parseFloat(newExpense.totalAmount),
        splitType: newExpense.splitType,
      });
      setNewExpense({ description: "", totalAmount: "", splitType: "equal" });
      setShowExpenseForm(false);
      showAlert("success", "Expense added successfully");
      fetchAll();
    } catch (err) {
      showAlert("error", err.response?.data?.message || "Failed to add expense");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    if (!window.confirm("Remove this expense? This will recalculate all balances.")) return;
    try {
      await api.delete(`/expenses/${expenseId}`);
      showAlert("success", "Expense removed");
      fetchAll();
    } catch (err) {
      showAlert("error", err.response?.data?.message || "Failed to delete");
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/groups/${id}/invite`, { email: inviteEmail });
      setInviteEmail("");
      setShowInviteForm(false);
      showAlert("success", "Member added to group");
      fetchAll();
    } catch (err) {
      showAlert("error", err.response?.data?.message || "Failed to invite");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-wrapper">
        <div className="card" style={{ marginBottom: 16 }}>
          {[1,2,3].map(i => <SkeletonRow key={i} />)}
        </div>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="page-wrapper">
        <div className="empty-state">
          <p>Group not found. <span className="link" onClick={() => navigate("/dashboard")}>Go back</span></p>
        </div>
      </div>
    );
  }

  const allSettled = transactions.length === 0;

  return (
    <div className="page-wrapper">
      {/* Header */}
      <div className="gd-header">
        <div>
          <button className="btn-back" onClick={() => navigate("/dashboard")}>
            ← Dashboard
          </button>
          <h1>{group.name}</h1>
          {group.description && (
            <p className="gd-desc">{group.description}</p>
          )}
        </div>
        <button
          className="btn-invite"
          onClick={() => setShowInviteForm(!showInviteForm)}
        >
          + Invite Member
        </button>
      </div>

      {/* Alert Banner */}
      {alert && (
        <div className={`alert alert-${alert.type}`}>
          {alert.type === "success" ? "✓" : "⚠️"} {alert.message}
          <button onClick={() => setAlert(null)}>✕</button>
        </div>
      )}

      {/* Invite Form */}
      {showInviteForm && (
        <div className="card inline-card">
          <form onSubmit={handleInvite} className="inline-form">
            <input
              type="email"
              placeholder="Enter member's email address"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              autoFocus
              required
            />
            <button type="submit" className="btn-submit" disabled={submitting}>
              {submitting ? "Adding..." : "Add Member"}
            </button>
            <button
              type="button"
              className="btn-cancel"
              onClick={() => setShowInviteForm(false)}
            >
              Cancel
            </button>
          </form>
        </div>
      )}

      {/* Top Row: Members + Balances side by side */}
      <div className="two-col">
        {/* Members */}
        <div className="card">
          <h2 className="section-title">Members</h2>
          <div className="members-list">
            {group.members.map((m) => (
              <div key={m.user._id} className="member-item">
                <div className="member-avatar">
                  {m.user.name.charAt(0).toUpperCase()}
                </div>
                <div className="member-info">
                  <span className="member-name">{m.user.name}</span>
                  <span className="member-email">{m.user.email}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Net Balances per member */}
        <div className="card">
          <h2 className="section-title">Net Balances</h2>
          <div className="balance-list">
            {balances.map((b) => (
              <div key={b.user.id} className="balance-item">
                <span className="balance-name">{b.user.name}</span>
                <span
                  className={`balance-amount ${
                    b.netBalance > 0
                      ? "positive"
                      : b.netBalance < 0
                      ? "negative"
                      : "zero"
                  }`}
                >
                  {b.netBalance > 0
                    ? `+₹${b.netBalance}`
                    : b.netBalance < 0
                    ? `-₹${Math.abs(b.netBalance)}`
                    : "Settled ✓"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Simplified Settlements — THE MAIN FEATURE */}
      <div className={`card settlements-card ${allSettled ? "settled" : ""}`}>
        <div className="section-header-row">
          <h2 className="section-title">
            💡 Simplified Settlements
          </h2>
          {allSettled && (
            <span className="badge badge-green">All Settled ✓</span>
          )}
        </div>

        {allSettled ? (
          <p className="settled-msg">
            🎉 Everyone is settled up! No transactions needed.
          </p>
        ) : (
          <>
            <p className="settlements-hint">
              Minimum {transactions.length} transaction{transactions.length > 1 ? "s" : ""} needed to settle all debts
            </p>
            <div className="txn-list">
              {transactions.map((txn, idx) => (
                <div key={idx} className="txn-row">
                  <div className="txn-left">
                    <div className="txn-avatar debtor">
                      {txn.from.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <span className="txn-name">{txn.from.name}</span>
                      <span className="txn-label">pays</span>
                      <div className="txn-avatar creditor">
                        {txn.to.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="txn-name">{txn.to.name}</span>
                    </div>
                  </div>
                  <div className="txn-amount">₹{txn.amount}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Expenses Section */}
      <div className="card">
        <div className="section-header-row">
          <h2 className="section-title">Expenses</h2>
          <button
            className="btn-add-expense"
            onClick={() => setShowExpenseForm(!showExpenseForm)}
          >
            {showExpenseForm ? "Cancel" : "+ Add Expense"}
          </button>
        </div>

        {/* Add Expense Form */}
        {showExpenseForm && (
          <div className="expense-form-wrap">
            <form onSubmit={handleAddExpense} className="expense-form">
              <div className="field">
                <label>Description</label>
                <input
                  type="text"
                  placeholder="e.g. Hotel, Dinner, Fuel"
                  value={newExpense.description}
                  onChange={(e) =>
                    setNewExpense({ ...newExpense, description: e.target.value })
                  }
                  required
                  autoFocus
                />
              </div>
              <div className="field">
                <label>Amount (₹)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={newExpense.totalAmount}
                  onChange={(e) =>
                    setNewExpense({ ...newExpense, totalAmount: e.target.value })
                  }
                  required
                  min="1"
                />
              </div>
              <div className="field">
                <label>Split</label>
                <select
                  value={newExpense.splitType}
                  onChange={(e) =>
                    setNewExpense({ ...newExpense, splitType: e.target.value })
                  }
                >
                  <option value="equal">Equal Split</option>
                </select>
              </div>
              <button
                type="submit"
                className="btn-submit"
                disabled={submitting}
              >
                {submitting ? "Adding..." : "Add"}
              </button>
            </form>
          </div>
        )}

        {/* Expenses Table */}
        {expenses.length === 0 ? (
          <div className="empty-expenses">
            <p>🧾 No expenses yet. Add your first one above!</p>
          </div>
        ) : (
          <div className="expenses-table-wrap">
            <table className="expenses-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Paid By</th>
                  <th>Split Among</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((expense) => (
                  <tr key={expense._id}>
                    <td className="td-desc">{expense.description}</td>
                    <td className="td-amount">₹{expense.totalAmount}</td>
                    <td>
                      <span className="badge badge-purple">
                        {expense.paidBy?.name}
                      </span>
                    </td>
                    <td>
                      <div className="split-list">
                        {expense.splitAmong.map((s) => (
                          <span key={s.user._id} className="split-chip">
                            {s.user.name}
                            <em>₹{s.amount}</em>
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="td-date">
                      {new Date(expense.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </td>
                    <td>
                      {expense.paidBy?._id === user.id && (
                        <button
                          className="btn-del"
                          onClick={() => handleDeleteExpense(expense._id)}
                          title="Delete expense"
                        >
                          🗑
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default GroupDetail;