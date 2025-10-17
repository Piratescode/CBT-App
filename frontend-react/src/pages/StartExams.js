import React, { useEffect, useState } from "react";
import axios from "axios";

export default function StartExams() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("access");

  const fetchSessions = async () => {
    try {
      const res = await axios.get("http://127.0.0.1:8000/api/exam-sessions/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSessions(res.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch exam sessions");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
    // eslint-disable-next-line
  }, []);

  const handleStart = async (id) => {
    try {
      await axios.post(
        `http://127.0.0.1:8000/api/exam-sessions/${id}/start/`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("✅ Exam started successfully");
      fetchSessions();
    } catch (err) {
      console.error(err);
      alert("❌ Failed to start exam");
    }
  };

  const handleEnd = async (id) => {
    try {
      await axios.post(
        `http://127.0.0.1:8000/api/exam-sessions/${id}/end/`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("✅ Exam ended successfully");
      fetchSessions();
    } catch (err) {
      console.error(err);
      alert("❌ Failed to end exam");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this exam session?"))
      return;

    try {
      await axios.delete(
        `http://127.0.0.1:8000/api/exam-sessions/${id}/`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("🗑️ Exam session deleted");
      fetchSessions();
    } catch (err) {
      console.error(err);
      alert("❌ Failed to delete exam session");
    }
  };

  if (loading) return <p>Loading exam sessions...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;

  return (
    <div style={{ padding: "20px" }}>
      <h2>Start / Manage Exam Sessions</h2>

      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          marginTop: "20px",
          background: "#fff",
        }}
      >
        <thead>
          <tr style={{ background: "#f1f5f9" }}>
            <th style={th}>ID</th>
            <th style={th}>Session</th>
            <th style={th}>Term</th>
            <th style={th}>Classes</th>
            <th style={th}>Subjects</th>
            <th style={th}>Status</th>
            <th style={th}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {sessions.length === 0 ? (
            <tr>
              <td colSpan="7" style={{ textAlign: "center", padding: "10px" }}>
                No exam sessions created yet.
              </td>
            </tr>
          ) : (
            sessions.map((s) => (
              <tr key={s.id}>
                <td style={td}>{s.id}</td>
                <td style={td}>{s.academic_session?.name}</td>
                <td style={td}>{s.term?.name}</td>
                <td style={td}>
                  {s.classes && s.classes.length > 0
                    ? s.classes.map((c) => c.code).join(", ")
                    : "—"}
                </td>
                <td style={td}>
                  {s.subjects && s.subjects.length > 0
                    ? s.subjects.map((sub) => sub.name).join(", ")
                    : "—"}
                </td>
                <td style={td}>
                  {s.is_active ? (
                    <span style={{ color: "green", fontWeight: "bold" }}>
                      Active
                    </span>
                  ) : (
                    <span style={{ color: "red", fontWeight: "bold" }}>
                      Inactive
                    </span>
                  )}
                </td>
                <td style={td}>
                  {!s.is_active ? (
                    <button
                      onClick={() => handleStart(s.id)}
                      style={btn("green")}
                    >
                      Start
                    </button>
                  ) : (
                    <button onClick={() => handleEnd(s.id)} style={btn("red")}>
                      End
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(s.id)}
                    style={btn("gray")}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

const th = {
  padding: "10px",
  border: "1px solid #ddd",
  textAlign: "left",
};

const td = {
  padding: "8px",
  border: "1px solid #ddd",
};

const btn = (color) => ({
  marginRight: "5px",
  padding: "5px 10px",
  border: "none",
  borderRadius: "4px",
  color: "#fff",
  background:
    color === "green"
      ? "#22c55e"
      : color === "red"
      ? "#ef4444"
      : "#6b7280",
  cursor: "pointer",
});
