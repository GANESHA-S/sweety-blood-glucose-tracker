
import { useEffect, useState } from "react";
import {
    getReadings,
    updateReading,
    deleteReading
} from "../services/readingService";
import { TIME_SLOTS, slotLabels } from "../constants/slots";
import { getToday } from "../utils/date";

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

    // Bumping this number makes the effect below load the readings again
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        const loadReadings = async () => {
            try {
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

        loadReadings();
    }, [refreshKey]);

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

        setSaving(true);
        setError("");

        try {
            // Keep an empty box empty so the server can ask for a value
            await updateReading(editingId, {
                ...editForm,
                glucose_value:
                    editForm.glucose_value === ""
                        ? ""
                        : Number(editForm.glucose_value)
            });

            setEditingId(null);
            setRefreshKey((key) => key + 1);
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
                                    noValidate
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
                                            {TIME_SLOTS.map((slot) => (
                                                <option key={slot.value} value={slot.value}>
                                                    {slot.label}
                                                </option>
                                            ))}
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
