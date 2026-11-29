
import { NavLink, useNavigate } from "react-router-dom";

function Sidebar({ collapsed, onToggle }) {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem("token");
        navigate("/");
    };

    const links = [
        { path: "/dashboard", icon: "◫", label: "Overview" },
        { path: "/add-reading", icon: "+", label: "Add Reading" },
        { path: "/history", icon: "▤", label: "Reading History" },
        { path: "/reports", icon: "▥", label: "Reports" }
    ];

    return (
        <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
            <div className="sidebar-header">
                {!collapsed && (
                    <h2 className="sidebar-logo">Sweety</h2>
                )}

                <button
                    className="sidebar-toggle"
                    onClick={onToggle}
                    aria-label="Toggle sidebar"
                >
                    {collapsed ? "»" : "«"}
                </button>
            </div>

            <nav className="sidebar-nav">
                {links.map((link) => (
                    <NavLink
                        key={link.path}
                        to={link.path}
                        className={({ isActive }) =>
                            `sidebar-link ${isActive ? "active" : ""}`
                        }
                        title={link.label}
                    >
                        <span className="nav-icon">{link.icon}</span>
                        {!collapsed && <span>{link.label}</span>}
                    </NavLink>
                ))}
            </nav>

            <div className="sidebar-footer">
                <button
                    className="sidebar-link logout-button"
                    onClick={handleLogout}
                    title="Logout"
                >
                    <span className="nav-icon">↪</span>
                    {!collapsed && <span>Logout</span>}
                </button>
            </div>
        </aside>
    );
}

export default Sidebar;
