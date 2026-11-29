
import { useState } from "react";
import { Link } from "react-router-dom";
import { registerUser } from "../services/authService";

function Register() {
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    function handleChange(e) {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    }

    async function handleSubmit(e) {
        e.preventDefault();

        setMessage("");
        setError("");
        setLoading(true);

        try {
            const data = await registerUser(formData);

            setMessage(data.message || "Registration successful!");

            setFormData({
                name: "",
                email: "",
                password: "",
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to register. Please try again."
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
                        <h2>A simpler way to stay organised.</h2>

                        <p>
                            Create your account and keep your readings
                            organised in one convenient place.
                        </p>
                    </div>

                    <div className="brand-decoration">
                        <div className="decoration-circle circle-one"></div>
                        <div className="decoration-circle circle-two"></div>

                        <div className="decoration-card">
                            <span className="decoration-label">
                                Your personal space
                            </span>
                            <div className="decoration-line"></div>
                            <div className="decoration-line short"></div>
                            <span className="decoration-caption">
                                Your journey starts here
                            </span>
                        </div>
                    </div>

                    <p className="brand-footer">
                        Your personal glucose tracking companion
                    </p>
                </div>
            </section>

            {/* Registration Form */}
            <section className="auth-form-panel">
                <div className="auth-form-container">

                    <div className="auth-heading">
                        <span className="auth-eyebrow">
                            GET STARTED
                        </span>

                        <h2>Create your account</h2>

                        <p>
                            Enter your details to get started with Sweety.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="auth-form">

                        <div className="form-group">
                            <label htmlFor="name">Full name</label>

                            <input
                                id="name"
                                type="text"
                                name="name"
                                placeholder="Enter your full name"
                                value={formData.name}
                                onChange={handleChange}
                                autoComplete="name"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="register-email">
                                Email address
                            </label>

                            <input
                                id="register-email"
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
                            <label htmlFor="register-password">
                                Password
                            </label>

                            <input
                                id="register-password"
                                type="password"
                                name="password"
                                placeholder="Create a password (at least 8 characters)"
                                value={formData.password}
                                onChange={handleChange}
                                autoComplete="new-password"
                                minLength={8}
                                required
                            />
                        </div>

                        {message && (
                            <div className="auth-success" role="status">
                                {message}
                            </div>
                        )}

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
                            {loading ? "Creating account..." : "Create Account"}
                        </button>

                    </form>

                    <p className="auth-switch">
                        Already have an account?
                        <Link to="/"> Sign in</Link>
                    </p>

                </div>
            </section>

        </div>
    );
}

export default Register;
