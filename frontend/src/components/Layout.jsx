import { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import ThemeToggle from "./ThemeToggle";
import BottomNavigation from "./BottomNavigation";

function Layout() {
    const [collapsed, setCollapsed] = useState(false);

    const [theme, setTheme] = useState(() => {
        return localStorage.getItem("theme") || "light";
    });

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("theme", theme);
    }, [theme]);

    const toggleSidebar = () => {
        setCollapsed((previous) => !previous);
    };

    const toggleTheme = () => {
        setTheme((previous) =>
            previous === "light" ? "dark" : "light"
        );
    };

    return (
        <div className="app-layout">
            <Sidebar
                collapsed={collapsed}
                onToggle={toggleSidebar}
            />

            <main className="app-main">
                <header className="topbar">
                    <div>
                        <span className="topbar-brand">Sweety</span>
                        <p className="topbar-subtitle">
                            Your personal glucose tracking companion
                        </p>
                    </div>

                    <ThemeToggle
                        theme={theme}
                        onToggle={toggleTheme}
                    />
                </header>

                <div className="page-container">
                    <Outlet />
                </div>
            </main>
            <BottomNavigation />
        </div>
    );
}

export default Layout;
