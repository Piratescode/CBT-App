import React, { useEffect, useState } from "react";
import API from "../api";
import "./CreateExam.css"; // custom styles

export default function CreateExam() {
  const [schoolInfo, setSchoolInfo] = useState(null);
  const [classes, setClasses] = useState([]);

  const [duration, setDuration] = useState(""); // in minutes
  const [selectedClasses, setSelectedClasses] = useState([]);
  const [subjectsByClass, setSubjectsByClass] = useState({});
  const [selectedSubjects, setSelectedSubjects] = useState({});

  const [showPreview, setShowPreview] = useState(false);

  // ✅ Load School Info + Classes
  useEffect(() => {
    API.get("school-info/")
      .then((res) => {
        if (res.data.length > 0) {
          setSchoolInfo(res.data[0]); // Assume only one school info
        }
      })
      .catch((err) => console.error("Failed to load school info", err));

    API.get("classes/")
      .then((res) => setClasses(res.data))
      .catch((err) => console.error("Failed to load classes", err));
  }, []);

  const toggleClass = async (cls) => {
    if (selectedClasses.includes(cls.id)) {
      setSelectedClasses((prev) => prev.filter((c) => c !== cls.id));
      setSelectedSubjects((prev) => {
        const copy = { ...prev };
        delete copy[cls.id];
        return copy;
      });
    } else {
      setSelectedClasses((prev) => [...prev, cls.id]);
      try {
        const res = await API.get(`classes/${cls.id}/subjects/`);
        setSubjectsByClass((prev) => ({ ...prev, [cls.id]: res.data }));
        setSelectedSubjects((prev) => ({ ...prev, [cls.id]: [] }));
      } catch (err) {
        console.error(err);
      }
    }
  };

  const toggleSubject = (clsId, subjId) => {
    setSelectedSubjects((prev) => {
      const existing = prev[clsId] || [];
      if (existing.includes(subjId)) {
        return { ...prev, [clsId]: existing.filter((s) => s !== subjId) };
      }
      if (existing.length >= 4) {
        alert("⚠️ You can only select up to 4 subjects per class.");
        return prev;
      }
      return { ...prev, [clsId]: [...existing, subjId] };
    });
  };

  const createExam = async () => {
    if (!schoolInfo || !duration || selectedClasses.length === 0) {
      alert("⚠️ Please complete all required fields.");
      return;
    }

    // Flatten subjects into one array
    const selectedSubjectIds = Object.values(selectedSubjects).flat();

    try {
      await API.post("exam-sessions/", {
        duration_minutes: parseInt(duration),
        classes: selectedClasses,
        subjects: selectedSubjectIds,
      });

      alert("✅ Exam Session Created!");

      // Reset form
      setDuration("");
      setSelectedClasses([]);
      setSelectedSubjects({});
      setSubjectsByClass({});
      setShowPreview(false);
    } catch (err) {
      console.error("❌ Failed to create exam:", err.response?.data || err.message);
      alert("❌ Failed to create exam: " + JSON.stringify(err.response?.data || err.message));
    }
  };

  const getClassCode = (id) => classes.find((c) => c.id === id)?.code || "";

  return (
    <div className="page-container create-exam">
      <h2>Create Exam Session</h2>

      {/* ✅ Display School Info */}
      {schoolInfo && (
        <div className="form-section">
          <p>
            <strong>Session:</strong> {schoolInfo.session}
          </p>
          <p>
            <strong>Term:</strong> {schoolInfo.term}
          </p>
        </div>
      )}

      {/* Duration */}
      <div className="form-section">
        <div>
          <label>Duration (minutes)</label>
          <input
            type="number"
            min="1"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            placeholder="e.g. 60"
          />
        </div>
      </div>

      {/* Classes */}
      <div className="form-section">
        <h4>Select Classes</h4>
        <div className="card-grid">
          {classes.map((c) => (
            <div
              key={c.id}
              className={`card ${selectedClasses.includes(c.id) ? "selected" : ""}`}
              onClick={() => toggleClass(c)}
            >
              {c.code}
            </div>
          ))}
        </div>
      </div>

      {/* Subjects by Class */}
      {selectedClasses.map((clsId) => (
        <div key={clsId} className="form-section">
          <h4>Subjects for {getClassCode(clsId)} (max 4)</h4>
          <div className="card-grid">
            {(subjectsByClass[clsId] || []).map((s) => (
              <div
                key={s.id}
                className={`card ${selectedSubjects[clsId]?.includes(s.id) ? "selected" : ""}`}
                onClick={() => toggleSubject(clsId, s.id)}
              >
                {s.name}
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Preview Toggle */}
      <div className="form-section">
        <button onClick={() => setShowPreview(!showPreview)}>
          {showPreview ? "❌ Hide Preview" : "👁️ Preview Exam Session"}
        </button>
      </div>

      {/* Preview Section */}
      {showPreview && (
        <div className="form-section preview-section">
          <h3>📋 Exam Preview</h3>
          {schoolInfo && (
            <>
              <p><strong>Session:</strong> {schoolInfo.session}</p>
              <p><strong>Term:</strong> {schoolInfo.term}</p>
            </>
          )}
          <p><strong>Duration:</strong> {duration} minutes</p>
          <div>
            <strong>Class & Subject Mapping:</strong>
            <ul>
              {selectedClasses.map((clsId) => (
                <li key={clsId}>
                  <strong>{getClassCode(clsId)}:</strong>{" "}
                  {(selectedSubjects[clsId] || [])
                    .map(
                      (subjId) =>
                        subjectsByClass[clsId]?.find((s) => s.id === subjId)?.name ||
                        "Unknown"
                    )
                    .join(", ") || "No subjects selected"}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Submit */}
      <button className="submit-btn" onClick={createExam}>
        ✅ Create Exam Session
      </button>
    </div>
  );
}
