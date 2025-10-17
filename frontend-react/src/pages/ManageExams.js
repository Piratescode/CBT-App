import React, { useEffect, useState } from "react";
import API from "../api"; // replace with correct path if different

export default function ManageExams() {
  const [activeExam, setActiveExam] = useState(null);
  const [Students, setStudents] = useState([]);

  const fetchExamData = async () => {
    try {
      const res = await api.get("exam-sessions/active/");
      if (res.data.active) {
        setActiveExam(res.data.exam);

        const candRes = await api.get(
          `exam-sessions/${res.data.exam.id}/Students/`
        );
        setStudents(candRes.data);
      } else {
        setActiveExam(null);
        setStudents([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchExamData();
    const interval = setInterval(fetchExamData, 10000); // poll every 10s
    return () => clearInterval(interval);
  }, []);

  const allowRelogin = async (examId) => {
    try {
      await api.post(`exam-sessions/${activeExam.id}/relogin/`, {
        exam_id: examId,
      });
      alert("✅ Relogin allowed");
      fetchExamData();
    } catch (err) {
      console.error(err);
      alert("❌ Failed to allow relogin");
    }
  };

  const releaseIP = async (examId) => {
    try {
      await api.post(`exam-sessions/${activeExam.id}/release-ip/`, {
        exam_id: examId,
      });
      alert("✅ IP released");
      fetchExamData();
    } catch (err) {
      console.error(err);
      alert("❌ Failed to release IP");
    }
  };

  if (!activeExam) {
    return (
      <p style={{ padding: "20px", fontStyle: "italic" }}>
        No active exams running
      </p>
    );
  }

  return (
    <div className="page-container">
      <h2>Manage Exam</h2>
      <p>
        <strong>Exam:</strong> {activeExam.academic_session} -{" "}
        {activeExam.term}
      </p>

      <table>
        <thead>
          <tr>
            <th>Exam ID</th>
            <th>Student</th>
            <th>IP Address</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {Students.map((c) => (
            <tr key={c.exam_id}>
              <td>{c.exam_id}</td>
              <td>{c.full_name}</td>
              <td>{c.ip_address}</td>
              <td>
                <button onClick={() => allowRelogin(c.exam_id)}>
                  Allow Relogin
                </button>
                <button onClick={() => releaseIP(c.exam_id)}>Release IP</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
