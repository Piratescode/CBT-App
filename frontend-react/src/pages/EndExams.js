import React, { useEffect, useState } from "react";
import axios from "axios";

export default function EndExams() {
  const [exam, setExam] = useState(null);
  const [now, setNow] = useState(new Date());
  const [canEnd, setCanEnd] = useState(false);

  useEffect(() => {
    fetchExam();
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchExam = async () => {
    try {
      const res = await axios.get("http://127.0.0.1:8000/api/exams/active/");
      if (res.data.active) {
        setExam(res.data);
      } else {
        setExam(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (exam) {
      const end = new Date(exam.end_time);
      const diff = (now - end) / 1000; // seconds
      setCanEnd(diff >= 300); // 5 min after expiry
    }
  }, [exam, now]);

  const handleEndExam = async () => {
    try {
      await axios.post(`http://127.0.0.1:8000/api/exams/${exam.id}/end/`);
      alert("✅ Exam ended and all Students auto-submitted.");
      setExam(null);
    } catch (err) {
      console.error(err);
      alert("❌ Failed to end exam.");
    }
  };

  if (!exam) {
    return <div className="page-container"><h3>No Active Exams Running</h3></div>;
  }

  const endTime = new Date(exam.end_time);
  const remaining = Math.max(0, Math.floor((endTime - now) / 1000));

  return (
    <div className="page-container">
      <h2>End Exams</h2>
      <p><strong>Session:</strong> {exam.id}</p>
      <p><strong>End Time:</strong> {endTime.toLocaleTimeString()}</p>
      <p><strong>Remaining Time:</strong> {Math.floor(remaining / 60)}m {remaining % 60}s</p>

      <button 
        onClick={handleEndExam} 
        disabled={!canEnd}
        style={{
          background: canEnd ? "#dc2626" : "#9ca3af",
          color: "#fff",
          padding: "10px 20px",
          border: "none",
          borderRadius: "8px",
          marginTop: "20px",
          cursor: canEnd ? "pointer" : "not-allowed"
        }}
      >
        {canEnd ? "End Exam Now" : "Cannot End Yet"}
      </button>
    </div>
  );
}
