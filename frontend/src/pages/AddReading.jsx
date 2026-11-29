
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { addReading } from "../services/readingService";
import { TIME_SLOTS } from "../constants/slots";
import { getToday } from "../utils/date";

function AddReading() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        reading_date: getToday(),
        time_slot: "morning",
        glucose_value: ""
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");
        setLoading(true);

        try {
            // An empty box must stay empty (Number("") would become 0), so the
            // server can answer "Please enter a glucose value."
            const payload = {
                ...formData,
                glucose_value:
                    formData.glucose_value === ""
                        ? ""
                        : Number(formData.glucose_value)
            };

            const data = await addReading(payload);

            setSuccess(data.message || "Reading added successfully!");

            setFormData({
                reading_date: getToday(),
                time_slot: "morning",
                glucose_value: ""
            });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to add reading."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-container">

            <div className="page-header">
                <h1>Add Reading</h1>
                <p>Record a new glucose reading.</p>
            </div>

            <div className="reading-form-card card">

                <div className="form-card-heading">
                    <h2>Reading Details</h2>
                    <p>Enter the details of your reading below.</p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="reading-form"
                    noValidate
                >

                    <div className="form-group">
                        <label htmlFor="reading_date">
                            Reading Date
                        </label>

                        <input
                            id="reading_date"
                            type="date"
                            name="reading_date"
                            value={formData.reading_date}
                            onChange={handleChange}
                            max={getToday()}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="time_slot">
                            Time Slot
                        </label>

                        <select
                            id="time_slot"
                            name="time_slot"
                            value={formData.time_slot}
                            onChange={handleChange}
                            required
                        >
                            {TIME_SLOTS.map((slot) => (
                                <option key={slot.value} value={slot.value}>
                                    {slot.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="glucose_value">
                            Glucose Value (mg/dL)
                        </label>

                        <input
                            id="glucose_value"
                            type="number"
                            name="glucose_value"
                            value={formData.glucose_value}
                            onChange={handleChange}
                            min="40"
                            max="600"
                            step="1"
                            placeholder="Enter glucose value"
                            required
                        />
                    </div>

                    {error && (
                        <div className="auth-error" role="alert">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="auth-success" role="status">
                            {success}
                        </div>
                    )}

                    <div className="form-actions">
                        <button
                            type="submit"
                            className="btn-primary"
                            disabled={loading}
                        >
                            {loading ? "Saving..." : "Save Reading"}
                        </button>

                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => navigate("/dashboard")}
                            disabled={loading}
                        >
                            Cancel
                        </button>
                    </div>

                </form>
            </div>

        </div>
    );
}

export default AddReading;
