import React, { useEffect, useState } from "react";
import API from "../api";

export default function MonitorExams() {
  const [activeExam, setActiveExam] = useState(null);
  const [students, setStudents] = useState([]);

  const fetchExamData = async () => {
    try {
      // Active exam
      const res = await API.get("api/exams/active/");
      if (!res.data.active) {
        setActiveExam(null);
        setStudents([]);
        return;
      }

      const exam = res.data.exam;
      setActiveExam(exam);

      // Students activity
      const studentsRes = await API.get(`api/exams/${exam.id}/students/`);
      setStudents(studentsRes.data);
    } catch (err) {
      console.error("Error fetching exam data:", err);
      setActiveExam(null);
      setStudents([]);
    }
  };

  useEffect(() => {
    fetchExamData();
    const interval = setInterval(fetchExamData, 10000);
    return () => clearInterval(interval);
  }, []);

  if (!activeExam) return <p style={{ padding: 20, fontStyle: "italic" }}>No active exams running</p>;

  return (
    <div className="page-container">
      <h2>Monitor Exam</h2>
      <p><strong>Duration:</strong> {activeExam.duration_minutes} minutes</p>

      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>S/N</th>
            <th>Exam Number</th>
            <th>Full Name</th>
            <th>Class</th>
            <th>Started</th>
            <th>Connected</th>
            <th>Active</th>
            <th>IP Address</th>
          </tr>
        </thead>
        <tbody>
          {students.length === 0 ? (
            <tr>
              <td colSpan="8" style={{ textAlign: "center" }}>No student activity yet</td>
            </tr>
          ) : (
            students.map((s, i) => (
              <tr key={s.exam_number || i}>
                <td>{i + 1}</td>
                <td>{s.exam_number}</td>
                <td>{s.full_name}</td>
                <td>{s.className}</td>
                <td>{s.started ? "✅" : "❌"}</td>
                <td>{s.connected ? "🟢" : "🔴"}</td>
                <td>{s.active ? "Yes" : "No"}</td>
                <td>{s.ip_address || "N/A"}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
