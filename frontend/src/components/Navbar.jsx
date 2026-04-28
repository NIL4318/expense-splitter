import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Navbar.css";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <span className="navbar-brand" onClick={() => navigate("/dashboard")}>
          💸 SplitEase
        </span>
        {/* Breadcrumb — shows current section */}
        {location.pathname !== "/dashboard" && (
          <span className="navbar-breadcrumb">
            <span className="breadcrumb-sep">/</span>
            <span
              className="breadcrumb-link"
              onClick={() => navigate("/dashboard")}
            >
              Dashboard
            </span>
          </span>
        )}
      </div>

      <div className="navbar-right">
        <div className="navbar-avatar">
          {user?.name?.charAt(0).toUpperCase()}
        </div>
        <span className="navbar-user">{user?.name}</span>
        <button className="btn-logout" onClick={handleLogout}>
          Sign Out
        </button>
      </div>
    </nav>
  );
};

export default Navbar;