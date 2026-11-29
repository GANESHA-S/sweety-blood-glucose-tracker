
import { useEffect, useState } from "react";
import {
    getReadings,
    updateReading,
    deleteReading
} from "../services/readingService";

const slotLabels = {
    morning: "Morning",
    after_breakfast: "After Breakfast",
    after_lunch: "After Lunch",
    after_dinner: "After Dinner"
};

function getToday() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(date) {
    return new Date(`${String(date).split("T")[0]}T00:00:00`)
        .toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
}

function ReadingHistory() {
    const [readings, setReadings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({
        reading_date: "",
        time_slot: "morning",
        glucose_value: ""
    });

    const [saving, setSaving] = useState(false);

    const fetchReadings = async () => {
        try {
            setError("");
            const data = await getReadings();
            setReadings(data.readings || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load reading history."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReadings();
    }, []);

    const handleEdit = (reading) => {
        setEditingId(reading.id);

        setEditForm({
            reading_date: String(reading.reading_date).split("T")[0],
            time_slot: reading.time_slot,
            glucose_value: String(reading.glucose_value)
        });

        setError("");
    };

    const handleEditChange = (e) => {
        setEditForm({
            ...editForm,
            [e.target.name]: e.target.value
        });
    };

    const handleUpdate = async (e) => {
        e.preventDefault();

        const value = Number(editForm.glucose_value);

        if (!Number.isInteger(value) || value < 40 || value > 600) {
            setError("Enter a whole number between 40 and 600.");
            return;
        }

        setSaving(true);
        setError("");

        try {
            await updateReading(editingId, {
                ...editForm,
                glucose_value: value
            });

            setEditingId(null);
            await fetchReadings();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to update reading."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this reading?"
        );

        if (!confirmed) return;

        try {
            setError("");
            await deleteReading(id);
            setReadings((previous) =>
                previous.filter((reading) => reading.id !== id)
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to delete reading."
            );
        }
    };

    const cancelEdit = () => {
        setEditingId(null);
        setError("");
    };

    if (loading) {
        return (
            <div className="page-container">
                <p>Loading reading history...</p>
            </div>
        );
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>Reading History</h1>
                <p>View and manage your previously recorded readings.</p>
            </div>

            {error && (
                <div className="dashboard-error" role="alert">
                    {error}
                </div>
            )}

            {readings.length === 0 ? (
                <div className="empty-state card">
                    <h3>No readings found</h3>
                    <p>Your saved readings will appear here.</p>
                </div>
            ) : (
                <div className="history-list">
                    {readings.map((reading) => (
                        <div className="history-card card" key={reading.id}>
                            {editingId === reading.id ? (
                                <form
                                    className="history-edit-form"
                                    onSubmit={handleUpdate}
                                >
                                    <h3>Edit Reading</h3>

                                    <div className="form-group">
                                        <label htmlFor={`date-${reading.id}`}>
                                            Reading Date
                                        </label>
                                        <input
                                            id={`date-${reading.id}`}
                                            type="date"
                                            name="reading_date"
                                            value={editForm.reading_date}
                                            onChange={handleEditChange}
                                            max={getToday()}
                                            required
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor={`slot-${reading.id}`}>
                                            Time Slot
                                        </label>
                                        <select
                                            id={`slot-${reading.id}`}
                                            name="time_slot"
                                            value={editForm.time_slot}
                                            onChange={handleEditChange}
                                            required
                                        >
                                            <option value="morning">Morning</option>
                                            <option value="after_breakfast">
                                                After Breakfast
                                            </option>
                                            <option value="after_lunch">
                                                After Lunch
                                            </option>
                                            <option value="after_dinner">
                                                After Dinner
                                            </option>
                                        </select>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor={`value-${reading.id}`}>
                                            Glucose Value (mg/dL)
                                        </label>
                                        <input
                                            id={`value-${reading.id}`}
                                            type="number"
                                            name="glucose_value"
                                            min="40"
                                            max="600"
                                            step="1"
                                            value={editForm.glucose_value}
                                            onChange={handleEditChange}
                                            required
                                        />
                                    </div>

                                    <div className="form-actions">
                                        <button
                                            type="submit"
                                            className="btn-primary"
                                            disabled={saving}
                                        >
                                            {saving ? "Updating..." : "Save Changes"}
                                        </button>

                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            onClick={cancelEdit}
                                            disabled={saving}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <>
                                    <div className="history-card-details">
                                        <h3>
                                            {slotLabels[reading.time_slot] ||
                                                reading.time_slot}
                                        </h3>
                                        <p>{formatDate(reading.reading_date)}</p>
                                    </div>

                                    <div className="history-card-right">
                                        <div className="history-reading-value">
                                            {reading.glucose_value}
                                            <span> mg/dL</span>
                                        </div>

                                        <div className="history-actions">
                                            <button
                                                type="button"
                                                className="history-edit-button"
                                                onClick={() => handleEdit(reading)}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                className="history-delete-button"
                                                onClick={() =>
                                                    handleDelete(reading.id)
                                                }
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default ReadingHistory;
