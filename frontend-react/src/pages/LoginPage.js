import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api";
import "./LoginPage.css";

export default function LoginPage() {
  const [examNumber, setExamNumber] = useState("");
  const [error, setError] = useState("");
  const [schoolInfo, setSchoolInfo] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Fetch school info for branding
    fetch("http://127.0.0.1:8000/api/school-info/")
      .then((res) => res.json())
      .then((data) => {
        if (data.length > 0) setSchoolInfo(data[0]);
      })
      .catch((err) => console.error("School Info Error:", err));
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const res = await fetch("http://127.0.0.1:8000/api/login/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ exam_number: examNumber }),
      });

      if (!res.ok) {
        const errData = await res.json();
        setError(errData.error || "❌ Invalid Exam Number. Please try again.");
        return;
      }

      const studentData = await res.json();

      // If there's no active exam, show error
      if (!studentData.active_exam) {
        setError("⚠️ No active exams at the moment. Please wait for activation.");
        return;
      }

      // Save student + exam info
      localStorage.setItem("Student", JSON.stringify(studentData));
      localStorage.setItem("ActiveExam", JSON.stringify(studentData.active_exam));
      navigate("/exam");

    } catch (err) {
      console.error(err);
      setError("❌ Network error. Please try again.");
    }
  };

  return (
    <div className="Student-login-container">
      <div className="Student-login-form">
        {schoolInfo?.badge && (
          <img
            src={`http://127.0.0.1:8000${schoolInfo.badge}`}
            alt="School Logo"
            className="school-logo"
          />
        )}

        <h2>{schoolInfo?.school_name || "St Thaddeus CBT Exams"}</h2>
        {schoolInfo?.motto && <p className="school-motto">{schoolInfo.motto}</p>}

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label>Exam Number</label>
            <input
              type="text"
              value={examNumber}
              onChange={(e) => setExamNumber(e.target.value)}
              placeholder="EG. 2025/JSS1A/001"
              required
            />
          </div>

          {error && <p className="error">{error}</p>}

          <button type="submit" className="login-btn">
            Start Exam
          </button>
        </form>

        <div className="footer-watermark">
          Alhamdu Stephen - MiraDev System &copy; {new Date().getFullYear()}
        </div>
      </div>
    </div>
  );
}
