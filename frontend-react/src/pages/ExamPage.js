import React, { useState, useEffect } from "react";
import API from "../api";
import "./ExamPage.css";

export default function ExamPage() {
  const [Student, setStudent] = useState(null);
  const [exam, setExam] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [activeSubject, setActiveSubject] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [responses, setResponses] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const StudentId = localStorage.getItem("Student_id");
    const StudentName = localStorage.getItem("Student_name");
    const examNumber = localStorage.getItem("exam_number");
    const StudentClass = localStorage.getItem("class");

    if (!StudentId) {
      setLoading(false);
      return;
    }

    setStudent({
      id: StudentId,
      name: StudentName,
      exam_number: examNumber,
      class: StudentClass,
    });

    // Load active exam
    API.get("/active-exam/")
      .then((res) => {
        if (res.data.active) {
          const examData = res.data.exam;
          setExam(examData);

          // Calculate time left dynamically
          if (examData.start_time && examData.duration_minutes) {
            const startTime = new Date(examData.start_time);
            const endTime = new Date(startTime.getTime() + examData.duration_minutes * 60000);
            const now = new Date();
            const diff = Math.floor((endTime - now) / 1000);
            setTimeLeft(diff > 0 ? diff : 0);
          }

          // Fetch exam details (with subjects)
          API.get(`/exam-sessions/${examData.id}/`)
            .then((examRes) => {
              setSubjects(examRes.data.subjects || []);
              if (examRes.data.subjects && examRes.data.subjects.length > 0) {
                const firstSubj = examRes.data.subjects[0];
                setActiveSubject(firstSubj);
                loadQuestions(firstSubj.id);
              }
              setLoading(false);
            })
            .catch(() => setLoading(false));
        } else {
          setLoading(false);
        }
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft]);

  const loadQuestions = (subjectId) => {
    API.get(`/questions/?subject=${subjectId}`)
      .then((res) => {
        setQuestions(res.data);
      })
      .catch((err) => console.error(err));
  };

  const handleAnswer = (questionId, option) => {
    setResponses((prev) => ({ ...prev, [questionId]: option }));
  };

  const handleSubmit = () => {
    alert("✅ Exam submitted successfully!");
    // TODO: send responses to backend
  };

  if (loading) return <div>Loading exam details...</div>;
  if (!exam) return <div>No active exam. Please contact your administrator.</div>;

  return (
    <div className="exam-container">
      {/* Sidebar with subjects */}
      <aside className="sidebar">
        <h3>Subjects</h3>
        <ul>
          {subjects.map((s) => (
            <li
              key={s.id}
              className={activeSubject?.id === s.id ? "active" : ""}
              onClick={() => {
                setActiveSubject(s);
                loadQuestions(s.id);
              }}
            >
              {s.name}
            </li>
          ))}
        </ul>

        <h3>Time Left</h3>
        <p>
          {Math.floor(timeLeft / 60)}:{("0" + (timeLeft % 60)).slice(-2)}
        </p>

        <button className="submit-btn" onClick={handleSubmit}>
          Submit Exam
        </button>
      </aside>

      {/* Main Question Area */}
      <main className="question-area">
        <h2>{activeSubject?.name}</h2>
        {questions.map((q, idx) => (
          <div key={q.id} className="question-card">
            <p>
              <strong>Q{idx + 1}.</strong>{" "}
              <span dangerouslySetInnerHTML={{ __html: q.text }} />
            </p>
            <ul>
              {q.options.map((o, i) => (
                <li key={i}>
                  <label>
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      checked={responses[q.id] === o.text}
                      onChange={() => handleAnswer(q.id, o.text)}
                    />
                    <span
                      dangerouslySetInnerHTML={{
                        __html: `${String.fromCharCode(65 + i)}. ${o.text}`,
                      }}
                    />
                  </label>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </main>

      {/* Student Photocard */}
      <aside className="photocard">
        <h3>Photocard</h3>
        <p>
          <strong>{Student?.name}</strong>
        </p>
        <p>{Student?.exam_number}</p>
        <p>{Student?.class}</p>
        {Student?.passport ? (
          <img src={`http://127.0.0.1:8000${Student.passport}`} alt="Passport" />
        ) : (
          <div className="no-passport">No Passport</div>
        )}

        {/* Exam Info Section */}
        <div className="exam-info">
          <h4>Exam Info</h4>
          <p>
            <strong>Session:</strong> {exam.academic_session_name || "N/A"}
          </p>
          <p>
            <strong>Term:</strong> {exam.term_name || "N/A"}
          </p>
          <p>
            <strong>Duration:</strong> {exam.duration_minutes} minutes
          </p>
          <p>
            <strong>End Time:</strong>{" "}
            {exam.start_time && exam.duration_minutes
              ? new Date(new Date(exam.start_time).getTime() + exam.duration_minutes * 60000).toLocaleString()
              : "N/A"}
          </p>
        </div>
      </aside>
    </div>
  );
}
