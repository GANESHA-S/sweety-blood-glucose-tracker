
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { loginUser } from "../services/authService";

function Login() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });

    // The API client redirects here with ?expired=1 when the token has expired
    const [error, setError] = useState(
        searchParams.get("expired")
            ? "Your session has expired. Please log in again."
            : ""
    );
    const [loading, setLoading] = useState(false);

    function handleChange(e) {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    }

    async function handleSubmit(e) {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            const data = await loginUser(formData);

            if (!data.token) {
                throw new Error("Login response did not contain a token.");
            }

            localStorage.setItem("token", data.token);
            navigate("/dashboard");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to login. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">

            {/* Branding Panel */}
            <section className="auth-brand-panel">
                <div className="brand-content">
                    <h1 className="brand-name">Sweety</h1>

                    <div className="brand-message">
                        <h2>Your health journey, made simpler.</h2>

                        <p>
                            Keep track of your readings, understand your
                            progress, and stay organised with Sweety.
                        </p>
                    </div>

                    <div className="brand-decoration">
                        <div className="decoration-circle circle-one"></div>
                        <div className="decoration-circle circle-two"></div>

                        <div className="decoration-card">
                            <span className="decoration-label">
                                Your daily progress
                            </span>
                            <div className="decoration-line"></div>
                            <div className="decoration-line short"></div>
                            <span className="decoration-caption">
                                One step at a time
                            </span>
                        </div>
                    </div>

                    <p className="brand-footer">
                        Your personal glucose tracking companion
                    </p>
                </div>
            </section>

            {/* Login Form */}
            <section className="auth-form-panel">
                <div className="auth-form-container">

                    <div className="auth-heading">
                        <span className="auth-eyebrow">
                            WELCOME BACK
                        </span>

                        <h2>Sign in to Sweety</h2>

                        <p>
                            Enter your details to access your account.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="auth-form">

                        <div className="form-group">
                            <label htmlFor="email">Email address</label>

                            <input
                                id="email"
                                type="email"
                                name="email"
                                placeholder="Enter your email"
                                value={formData.email}
                                onChange={handleChange}
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="password">Password</label>

                            <input
                                id="password"
                                type="password"
                                name="password"
                                placeholder="Enter your password"
                                value={formData.password}
                                onChange={handleChange}
                                autoComplete="current-password"
                                required
                            />
                        </div>

                        {error && (
                            <div className="auth-error" role="alert">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="auth-submit-button"
                            disabled={loading}
                        >
                            {loading ? "Signing in..." : "Sign In"}
                        </button>

                    </form>

                    <p className="auth-switch">
                        Don't have an account?
                        <Link to="/register"> Create account</Link>
                    </p>

                </div>
            </section>

        </div>
    );
}

export default Login;
