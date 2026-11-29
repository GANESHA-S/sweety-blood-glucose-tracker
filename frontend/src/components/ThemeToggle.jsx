
function ThemeToggle({ theme, onToggle }) {
    const isDark = theme === "dark";

    return (
        <button
            className="theme-toggle"
            onClick={onToggle}
            aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
            title={`Switch to ${isDark ? "light" : "dark"} theme`}
        >
            <span>{isDark ? "☀" : "☾"}</span>
            <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
        </button>
    );
}

export default ThemeToggle;
