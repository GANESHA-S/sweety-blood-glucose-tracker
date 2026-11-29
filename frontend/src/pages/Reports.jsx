
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
    ResponsiveContainer,
    LineChart,
    Line,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend
} from "recharts";

import {
    getDailyReport,
    getMonthToDateReport,
    getMonthlyReport
} from "../services/reportService";

const getToday = () => {
    const today = new Date();

    return [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");
};

const slotLabels = {
    morning: "Morning",
    after_breakfast: "After Breakfast",
    after_lunch: "After Lunch",
    after_dinner: "After Dinner"
};

function Reports() {
    const [selectedDate, setSelectedDate] = useState(getToday());
    const [reportType, setReportType] = useState("daily");

    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchReport = async () => {
            if (!selectedDate) return;

            setLoading(true);
            setError("");
            setReport(null);

            try {
                let data;

                if (reportType === "daily") {
                    data = await getDailyReport(selectedDate);
                } else if (reportType === "month-to-date") {
                    data = await getMonthToDateReport(selectedDate);
                } else {
                    data = await getMonthlyReport(selectedDate);
                }

                setReport(data);

            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load report. Please try again."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchReport();
    }, [reportType, selectedDate]);

    // Format YYYY-MM-DD
    const formatDate = (date) => {
        if (!date) return "-";

        const [year, month, day] = String(date).split("T")[0].split("-");

        return `${day}-${month}-${year}`;
    };

    // Format date for chart labels
    const formatChartDate = (date) => {
        if (!date) return "";

        const [, month, day] = date.split("-");

        return `${day}/${month}`;
    };

    // Daily chart data
    const dailyChartData = (report?.readings || []).map((reading) => ({
        time_slot: slotLabels[reading.time_slot] || reading.time_slot,
        glucose_value: Number(reading.glucose_value)
    }));

    // Month-to-date and previous-month chart data
    const historicalChartData = (report?.daily_trends || []).map((item) => ({
        date: formatChartDate(item.date),
        average: Number(item.average),
        highest: Number(item.highest),
        lowest: Number(item.lowest),
        total_readings: Number(item.total_readings)
    }));

    const isDaily = reportType === "daily";

    const reportTitle =
        reportType === "daily"
            ? "Daily Report"
            : reportType === "month-to-date"
                ? "Month-to-Date Report"
                : "Previous Month Report";

    const hasChartData = isDaily
        ? dailyChartData.length > 0
        : historicalChartData.length > 0;

    const chartData = isDaily
        ? dailyChartData
        : historicalChartData;

    return (
        <div className="reports-page">

            {/* Header */}
            <div className="reports-header">
                <div>
                    <span className="page-eyebrow">
                        HEALTH OVERVIEW
                    </span>

                    <h1>Glucose Reports</h1>

                    <p>
                        Track and review your glucose readings.
                    </p>
                </div>

                <Link to="/dashboard">
                    Back to Dashboard
                </Link>
            </div>

            {/* Report Controls */}
            <div className="report-controls">

                <div className="report-tabs">
                    <button
                        className={reportType === "daily" ? "active" : ""}
                        onClick={() => setReportType("daily")}
                    >
                        Daily
                    </button>

                    <button
                        className={reportType === "month-to-date" ? "active" : ""}
                        onClick={() => setReportType("month-to-date")}
                    >
                        Month-to-Date
                    </button>

                    <button
                        className={reportType === "monthly" ? "active" : ""}
                        onClick={() => setReportType("monthly")}
                    >
                        Previous Month
                    </button>
                </div>

                <div className="report-date-picker">
                    <label htmlFor="reportDate">
                        Select Date
                    </label>

                    <input
                        id="reportDate"
                        type="date"
                        value={selectedDate}
                        max={getToday()}
                        onChange={(e) => setSelectedDate(e.target.value)}
                    />
                </div>
            </div>

            {/* Loading */}
            {loading && (
                <div className="report-message">
                    <div className="loading-spinner"></div>
                    <p>Loading report...</p>
                </div>
            )}

            {/* Error */}
            {error && !loading && (
                <div className="report-error">
                    {error}
                </div>
            )}

            {/* Report Content */}
            {report && !loading && !error && (
                <>

                    {/* Period Heading */}
                    <div className="report-period">
                        <div>
                            <h2>{reportTitle}</h2>

                            <p>
                                {isDaily
                                    ? `Date: ${formatDate(report.date)}`
                                    : `Period: ${formatDate(report.start_date)} to ${formatDate(report.end_date)}`
                                }
                            </p>
                        </div>

                        <span className="report-period-badge">
                            {isDaily
                                ? "Daily Overview"
                                : reportType === "month-to-date"
                                    ? "Current Month"
                                    : "Previous Month"
                            }
                        </span>
                    </div>

                    {/* Summary Cards */}
                    <section className="summary-section">

                        <div className="section-heading">
                            <h3>Summary</h3>
                            <p>Your glucose statistics for this period.</p>
                        </div>

                        <div className="summary-grid">

                            <div className="summary-card">
                                <div className="summary-card-top">
                                    Highest Reading
                                    <span className="summary-icon purple">
                                        ↑
                                    </span>
                                </div>

                                <div className="summary-value">
                                    {report.highest ?? "N/A"}
                                </div>

                                <span className="summary-unit">
                                    mg/dL
                                </span>
                            </div>

                            <div className="summary-card">
                                <div className="summary-card-top">
                                    Lowest Reading
                                    <span className="summary-icon blue">
                                        ↓
                                    </span>
                                </div>

                                <div className="summary-value">
                                    {report.lowest ?? "N/A"}
                                </div>

                                <span className="summary-unit">
                                    mg/dL
                                </span>
                            </div>

                            <div className="summary-card">
                                <div className="summary-card-top">
                                    Average Reading
                                    <span className="summary-icon pink">
                                        ∼
                                    </span>
                                </div>

                                <div className="summary-value">
                                    {report.average ?? "N/A"}
                                </div>

                                <span className="summary-unit">
                                    mg/dL
                                </span>
                            </div>

                            <div className="summary-card">
                                <div className="summary-card-top">
                                    Total Readings
                                    <span className="summary-icon green">
                                        #
                                    </span>
                                </div>

                                <div className="summary-value">
                                    {report.total_readings ?? 0}
                                </div>

                                <span className="summary-unit">
                                    Recorded readings
                                </span>
                            </div>

                        </div>
                    </section>

                    {/* Charts */}
                    <section className="charts-section">

                        <div className="section-heading">
                            <h3>Glucose Trends</h3>

                            <p>
                                {isDaily
                                    ? "Your readings throughout the day."
                                    : "Your daily glucose trends during this period."
                                }
                            </p>
                        </div>

                        {!hasChartData ? (
                            <div className="empty-chart">
                                <span>▤</span>
                                <h3>No chart data available</h3>
                                <p>
                                    No glucose readings were recorded during this period.
                                </p>
                            </div>
                        ) : (
                            <div className="charts-grid">

                                {/* Line Chart */}
                                <div className="chart-card">

                                    <div className="chart-card-header">
                                        <div>
                                            <h3>Glucose Trend</h3>

                                            <p>
                                                {isDaily
                                                    ? "Readings by time slot"
                                                    : "Daily glucose average, highest and lowest"
                                                }
                                            </p>
                                        </div>

                                        <span className="chart-label">
                                            Line Chart
                                        </span>
                                    </div>

                                    <div className="chart-container">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <LineChart data={chartData}>
                                                <CartesianGrid
                                                    strokeDasharray="3 3"
                                                    vertical={false}
                                                />

                                                <XAxis
                                                    dataKey={isDaily ? "time_slot" : "date"}
                                                    tick={{ fontSize: 11 }}
                                                    angle={isDaily ? 0 : -35}
                                                    textAnchor={isDaily ? "middle" : "end"}
                                                    height={isDaily ? 35 : 65}
                                                />

                                                <YAxis
                                                    tick={{ fontSize: 11 }}
                                                    width={45}
                                                />

                                                <Tooltip />
                                                <Legend />

                                                {isDaily ? (
                                                    <Line
                                                        type="monotone"
                                                        dataKey="glucose_value"
                                                        name="Glucose"
                                                        stroke="#9875d1"
                                                        strokeWidth={3}
                                                        dot={{ r: 5 }}
                                                        activeDot={{ r: 7 }}
                                                    />
                                                ) : (
                                                    <>
                                                        <Line
                                                            type="monotone"
                                                            dataKey="average"
                                                            name="Average"
                                                            stroke="#9875d1"
                                                            strokeWidth={3}
                                                            dot={{ r: 3 }}
                                                        />

                                                        <Line
                                                            type="monotone"
                                                            dataKey="highest"
                                                            name="Highest"
                                                            stroke="#e58a9b"
                                                            strokeWidth={2}
                                                            dot={false}
                                                        />

                                                        <Line
                                                            type="monotone"
                                                            dataKey="lowest"
                                                            name="Lowest"
                                                            stroke="#65a9bd"
                                                            strokeWidth={2}
                                                            dot={false}
                                                        />
                                                    </>
                                                )}

                                            </LineChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                {/* Bar Chart */}
                                <div className="chart-card">

                                    <div className="chart-card-header">
                                        <div>
                                            <h3>
                                                {isDaily
                                                    ? "Reading Comparison"
                                                    : "Daily Average Glucose"
                                                }
                                            </h3>

                                            <p>
                                                {isDaily
                                                    ? "Glucose values by time slot"
                                                    : "Average glucose recorded each day"
                                                }
                                            </p>
                                        </div>

                                        <span className="chart-label">
                                            Bar Chart
                                        </span>
                                    </div>

                                    <div className="chart-container">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={chartData}>
                                                <CartesianGrid
                                                    strokeDasharray="3 3"
                                                    vertical={false}
                                                />

                                                <XAxis
                                                    dataKey={isDaily ? "time_slot" : "date"}
                                                    tick={{ fontSize: 11 }}
                                                    angle={isDaily ? 0 : -35}
                                                    textAnchor={isDaily ? "middle" : "end"}
                                                    height={isDaily ? 35 : 65}
                                                />

                                                <YAxis
                                                    tick={{ fontSize: 11 }}
                                                    width={45}
                                                />

                                                <Tooltip />
                                                <Legend />

                                                <Bar
                                                    dataKey={
                                                        isDaily
                                                            ? "glucose_value"
                                                            : "average"
                                                    }
                                                    name={
                                                        isDaily
                                                            ? "Glucose"
                                                            : "Daily Average"
                                                    }
                                                    fill="#9875d1"
                                                    radius={[5, 5, 0, 0]}
                                                />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                            </div>
                        )}
                    </section>

                    {/* Daily Readings Table */}
                    {isDaily && (
                        <section className="reading-details">

                            <div className="section-heading">
                                <h3>Individual Readings</h3>

                                <p>
                                    Detailed readings recorded on this date.
                                </p>
                            </div>

                            {(report.readings || []).length === 0 ? (
                                <div className="empty-readings">
                                    No readings found for this date.
                                </div>
                            ) : (
                                <div className="readings-table-wrapper">

                                    <table className="readings-table">
                                        <thead>
                                            <tr>
                                                <th>Time Slot</th>
                                                <th>Glucose Value</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {report.readings.map((reading) => (
                                                <tr key={reading.id}>
                                                    <td>
                                                        {slotLabels[reading.time_slot] || reading.time_slot}
                                                    </td>

                                                    <td>
                                                        {reading.glucose_value} mg/dL
                                                    </td>

                                                    <td>
                                                        <span className="recorded-badge">
                                                            Recorded
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>

                                </div>
                            )}

                        </section>
                    )}

                </>
            )}

        </div>
    );
}

export default Reports;
