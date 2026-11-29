
import { NavLink, useNavigate } from "react-router-dom";

function BottomNavigation() {
    const navigate = useNavigate();

    const links = [
        { path: "/dashboard", icon: "◫", label: "Overview" },
        { path: "/add-reading", icon: "+", label: "Add" },
        { path: "/history", icon: "▤", label: "History" },
        { path: "/reports", icon: "▥", label: "Reports" }
    ];

    const handleLogout = () => {
        localStorage.removeItem("token");
        navigate("/");
    };

    return (
        <nav className="bottom-navigation">
            {links.map((link) => (
                <NavLink
                    key={link.path}
                    to={link.path}
                    className={({ isActive }) =>
                        `bottom-nav-link ${isActive ? "active" : ""}`
                    }
                >
                    <span className="bottom-nav-icon">{link.icon}</span>
                    <span>{link.label}</span>
                </NavLink>
            ))}

            <button
                type="button"
                className="bottom-nav-link mobile-logout"
                onClick={handleLogout}
            >
                <span className="bottom-nav-icon">↪</span>
                <span>Logout</span>
            </button>
        </nav>
    );
}

export default BottomNavigation;
