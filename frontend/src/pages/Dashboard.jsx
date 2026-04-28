import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import { SkeletonCard } from "../components/Skeleton";
import "./Dashboard.css";

const Dashboard = () => {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [newGroup, setNewGroup] = useState({ name: "", description: "" });
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  const navigate = useNavigate();
  const { user } = useAuth();

  const fetchGroups = async () => {
    try {
      const res = await api.get("/groups");
      setGroups(res.data.groups);
    } catch (err) {
      setError("Failed to load groups");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!newGroup.name.trim()) return;
    setCreating(true);
    try {
      await api.post("/groups", newGroup);
      setNewGroup({ name: "", description: "" });
      setShowForm(false);
      fetchGroups();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create group");
    } finally {
      setCreating(false);
    }
  };

  // Pick a color accent per group based on index
  const accentColors = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444"];

  return (
    <div className="page-wrapper">
      {/* Welcome Header */}
      <div className="dash-header">
        <div>
          <h1>Welcome back, {user?.name?.split(" ")[0]} 👋</h1>
          <p className="dash-subtitle">
            {groups.length === 0
              ? "Create a group to start splitting expenses"
              : `You're in ${groups.length} group${groups.length > 1 ? "s" : ""}`}
          </p>
        </div>
        <button
          className={`btn-new-group ${showForm ? "active" : ""}`}
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? "✕ Cancel" : "+ New Group"}
        </button>
      </div>

      {error && (
        <div className="alert alert-error">
          ⚠️ {error}
          <button onClick={() => setError("")}>✕</button>
        </div>
      )}

      {/* Create Group Form */}
      {showForm && (
        <div className="card create-form-card">
          <h3>Create a New Group</h3>
          <form onSubmit={handleCreateGroup} className="create-form">
            <div className="form-row">
              <div className="field">
                <label>Group Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Goa Trip, Flat Expenses"
                  value={newGroup.name}
                  onChange={(e) =>
                    setNewGroup({ ...newGroup, name: e.target.value })
                  }
                  autoFocus
                  required
                />
              </div>
              <div className="field">
                <label>Description</label>
                <input
                  type="text"
                  placeholder="Optional note"
                  value={newGroup.description}
                  onChange={(e) =>
                    setNewGroup({ ...newGroup, description: e.target.value })
                  }
                />
              </div>
            </div>
            <button type="submit" className="btn-submit" disabled={creating}>
              {creating ? "Creating..." : "Create Group"}
            </button>
          </form>
        </div>
      )}

      {/* Groups Grid */}
      {loading ? (
        <div className="groups-grid">
          {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </div>
      ) : groups.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🗂️</div>
          <h3>No groups yet</h3>
          <p>Create your first group to start tracking shared expenses</p>
          <button className="btn-new-group" onClick={() => setShowForm(true)}>
            + Create Group
          </button>
        </div>
      ) : (
        <div className="groups-grid">
          {groups.map((group, idx) => {
            const color = accentColors[idx % accentColors.length];
            return (
              <div
                key={group._id}
                className="group-card"
                style={{ "--accent": color }}
                onClick={() => navigate(`/groups/${group._id}`)}
              >
                {/* Color accent dot */}
                <div className="group-card-accent" />

                <div className="group-card-body">
                  <h3>{group.name}</h3>
                  {group.description && (
                    <p className="group-card-desc">{group.description}</p>
                  )}
                </div>

                <div className="group-card-footer">
                  <span className="badge badge-purple">
                    👥 {group.members.length} member{group.members.length > 1 ? "s" : ""}
                  </span>
                  <span className="group-card-creator">
                    by {group.createdBy?.name}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Dashboard;