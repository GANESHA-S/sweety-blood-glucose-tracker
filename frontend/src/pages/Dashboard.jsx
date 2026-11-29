
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getReadings } from "../services/readingService";

const slotLabels = {
    morning: "Morning",
    after_breakfast: "After Breakfast",
    after_lunch: "After Lunch",
    after_dinner: "After Dinner"
};

function Dashboard() {
    const [readings, setReadings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        fetchReadings();
    }, []);

    const fetchReadings = async () => {
        try {
            setError("");

            const data = await getReadings();
            setReadings(data.readings || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load dashboard data."
            );
        } finally {
            setLoading(false);
        }
    };

    const latestReading = readings.length > 0
        ? readings[0]
        : null;

    const recentReadings = readings.slice(0, 5);

    const formatDate = (date) => {
        return new Date(`${String(date).split("T")[0]}T00:00:00`)
            .toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric"
            });
    };

    if (loading) {
        return (
            <div className="page-container">
                <p>Loading your overview...</p>
            </div>
        );
    }

    return (
        <div className="page-container">

            {/* Page Heading */}
            <div className="page-header">
                <div>
                    <h1>Welcome to Sweety</h1>
                    <p>
                        Here's an overview of your recorded readings.
                    </p>
                </div>
            </div>

            {/* Error Message */}
            {error && (
                <div className="dashboard-error" role="alert">
                    {error}
                </div>
            )}

            {/* Summary Cards */}
            <section className="summary-grid">

                <div className="summary-card">
                    <div className="summary-card-icon">▤</div>
                    <p>Total Readings</p>
                    <h2>{readings.length}</h2>
                    <span>Records saved</span>
                </div>

                <div className="summary-card">
                    <div className="summary-card-icon">◷</div>
                    <p>Latest Reading</p>

                    <h2>
                        {latestReading
                            ? `${latestReading.glucose_value} mg/dL`
                            : "--"}
                    </h2>

                    <span>
                        {latestReading
                            ? slotLabels[latestReading.time_slot] ||
                              latestReading.time_slot
                            : "No readings yet"}
                    </span>
                </div>

                <div className="summary-card">
                    <div className="summary-card-icon">▣</div>
                    <p>Latest Recorded Date</p>

                    <h2 className="summary-date">
                        {latestReading
                            ? formatDate(latestReading.reading_date)
                            : "--"}
                    </h2>

                    <span>Most recent record</span>
                </div>

            </section>

            {/* Quick Actions */}
            <section className="quick-actions">
                <div>
                    <h2>Quick Actions</h2>
                    <p>Manage your glucose records.</p>
                </div>

                <div className="quick-action-buttons">
                    <Link
                        to="/add-reading"
                        className="btn-primary"
                    >
                        + Add Reading
                    </Link>

                    <Link
                        to="/history"
                        className="btn-secondary"
                    >
                        View History
                    </Link>
                </div>
            </section>

            {/* Recent Readings */}
            <section className="recent-section">
                <div className="section-heading">
                    <div>
                        <h2>Recent Readings</h2>
                        <p>Your latest recorded entries.</p>
                    </div>

                    <Link to="/history" className="view-all-link">
                        View all
                    </Link>
                </div>

                {recentReadings.length === 0 ? (
                    <div className="empty-state card">
                        <h3>No readings yet</h3>
                        <p>
                            Your recorded readings will appear here.
                        </p>

                        <Link
                            to="/add-reading"
                            className="btn-primary"
                        >
                            Add Your First Reading
                        </Link>
                    </div>
                ) : (
                    <div className="recent-list">
                        {recentReadings.map((reading) => (
                            <div
                                className="recent-reading-card"
                                key={reading.id}
                            >
                                <div className="recent-reading-info">
                                    <h3>
                                        {slotLabels[reading.time_slot] ||
                                            reading.time_slot}
                                    </h3>

                                    <p>
                                        {formatDate(reading.reading_date)}
                                    </p>
                                </div>

                                <div className="recent-reading-value">
                                    {reading.glucose_value}
                                    <span> mg/dL</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

        </div>
    );
}

export default Dashboard;
