import React, { useEffect, useState } from "react";
import axios from "axios";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import "./QuestionBank.css";

function ConfirmModal({ message, onConfirm, onCancel }) {
  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <p>{message}</p>
        <div className="modal-buttons">
          <button onClick={onConfirm} className="confirm-btn">Yes</button>
          <button onClick={onCancel} className="cancel-btn">No</button>
        </div>
      </div>
    </div>
  );
}

export default function QuestionBank() {
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [questions, setQuestions] = useState([]);
  const [newQuestion, setNewQuestion] = useState("");
  const [options, setOptions] = useState([
    { text: "", correct: false },
    { text: "", correct: false },
  ]);
  const [file, setFile] = useState(null);

  // Delete confirmation modal state
  const [showConfirm, setShowConfirm] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState(null);

  // Edit mode state
  const [editingQuestionId, setEditingQuestionId] = useState(null);

  useEffect(() => {
    axios.get("http://127.0.0.1:8000/api/classes/")
      .then(res => setClasses(res.data))
      .catch(err => console.error(err));
  }, []);

  const loadSubjects = async (classId) => {
    setSelectedClass(classId);
    setSelectedSubject("");
    setSubjects([]);
    setQuestions([]);
    setEditingQuestionId(null);
    setNewQuestion("");
    setOptions([
      { text: "", correct: false },
      { text: "", correct: false },
    ]);
    try {
      const res = await axios.get(`http://127.0.0.1:8000/api/classes/${classId}/subjects/`);
      setSubjects(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadQuestions = async (subjectId) => {
    setSelectedSubject(subjectId);
    setQuestions([]);
    setEditingQuestionId(null);
    setNewQuestion("");
    setOptions([
      { text: "", correct: false },
      { text: "", correct: false },
    ]);
    try {
      const res = await axios.get(`http://127.0.0.1:8000/api/questions/?subject=${subjectId}`);
      setQuestions(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleOptionChange = (index, field, value) => {
    const updated = [...options];
    updated[index][field] = value;
    setOptions(updated);
  };

  const addOption = () => {
    if (options.length >= 6) return alert("⚠️ Max 6 options allowed.");
    setOptions([...options, { text: "", correct: false }]);
  };

  const removeOption = (index) => {
    if (options.length <= 2) return alert("⚠️ At least 2 options are required.");
    const updated = [...options];
    updated.splice(index, 1);
    setOptions(updated);
  };

  const saveQuestion = async () => {
    if (!newQuestion || !selectedSubject) {
      return alert("⚠️ Please select a subject and type a question.");
    }

    const hasCorrect = options.some((opt) => opt.correct);
    if (!hasCorrect) {
      return alert("⚠️ At least one option must be marked correct.");
    }

    try {
      if (editingQuestionId) {
        // Update existing question
        await axios.put(`http://127.0.0.1:8000/api/questions/${editingQuestionId}/`, {
          subject: selectedSubject,
          text: newQuestion,
          options: options,
        });
        alert("✅ Question updated!");
      } else {
        // Create new question
        await axios.post("http://127.0.0.1:8000/api/questions/", {
          subject: selectedSubject,
          text: newQuestion,
          options: options,
        });
        alert("✅ Question saved!");
      }
      setNewQuestion("");
      setOptions([
        { text: "", correct: false },
        { text: "", correct: false },
      ]);
      setEditingQuestionId(null);
      loadQuestions(selectedSubject);
    } catch (err) {
      console.error(err);
      alert("❌ Failed to save/update question");
    }
  };

  const handleUpload = async () => {
    if (!file || !selectedSubject) return alert("⚠️ Please select subject and file");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("subject", selectedSubject);
    try {
      await axios.post("http://127.0.0.1:8000/api/questions/bulk-upload/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      alert("✅ Bulk upload successful!");
      loadQuestions(selectedSubject);
    } catch (err) {
      console.error(err);
      alert("❌ Upload failed");
    }
  };

  // Delete confirmation modal
  const confirmDelete = (question) => {
    setQuestionToDelete(question);
    setShowConfirm(true);
  };

  const deleteQuestion = async () => {
    if (!questionToDelete) return;

    try {
      await axios.delete(`http://127.0.0.1:8000/api/questions/${questionToDelete.id}/`);
      alert("🗑️ Question deleted");
      setQuestions((prev) => prev.filter((q) => q.id !== questionToDelete.id));
    } catch (err) {
      console.error(err);
      alert("❌ Failed to delete question");
    } finally {
      setShowConfirm(false);
      setQuestionToDelete(null);
    }
  };

  const cancelDelete = () => {
    setShowConfirm(false);
    setQuestionToDelete(null);
  };

  // Load question data into editor for editing
  const startEditing = (question) => {
    setEditingQuestionId(question.id);
    setNewQuestion(question.text);
    if (Array.isArray(question.options) && question.options.length >= 2) {
      setOptions(
        question.options.map((opt) => ({
          text: opt.text,
          correct: opt.correct,
        }))
      );
    } else {
      setOptions([
        { text: "", correct: false },
        { text: "", correct: false },
      ]);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Cancel editing and reset form
  const cancelEditing = () => {
    setEditingQuestionId(null);
    setNewQuestion("");
    setOptions([
      { text: "", correct: false },
      { text: "", correct: false },
    ]);
  };

  return (
    <div className="page-container">
      <h2>Question Bank</h2>

      {/* Select Class */}
      <div className="form-section">
        <label>Select Class</label>
        <select value={selectedClass} onChange={(e) => loadSubjects(e.target.value)}>
          <option value="">-- Select Class --</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.code}</option>
          ))}
        </select>
      </div>

      {/* Select Subject */}
      {selectedClass && (
        <div className="form-section">
          <label>Select Subject</label>
          <select value={selectedSubject} onChange={(e) => loadQuestions(e.target.value)}>
            <option value="">-- Select Subject --</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      )}

      {selectedSubject && (
        <>
          <div className="form-section">
            <h4>Bulk Upload</h4>
            <input type="file" accept=".csv,.xlsx" onChange={(e) => setFile(e.target.files[0])} />
            <button onClick={handleUpload}>Upload Questions</button>
          </div>

          <div className="form-section">
            <h4>{editingQuestionId ? "Edit Question" : "New Question"}</h4>
            <ReactQuill
              theme="snow"
              value={newQuestion}
              onChange={setNewQuestion}
              placeholder="Type your question here..."
            />
            <h4>Options</h4>

            {options.map((opt, i) => (
              <div key={i} className="option-row styled-option">
                <input
                  type="checkbox"
                  checked={opt.correct}
                  onChange={(e) => handleOptionChange(i, "correct", e.target.checked)}
                  title="Mark as correct"
                />
                <ReactQuill
                  theme="snow"
                  value={opt.text}
                  onChange={(val) => handleOptionChange(i, "text", val)}
                  placeholder={`Option ${String.fromCharCode(65 + i)}`}
                  className="option-editor"
                />
                <button
                  className="remove-btn"
                  onClick={() => removeOption(i)}
                  title="Remove this option"
                >
                  ❌
                </button>
              </div>
            ))}

            <button className="add-option-btn" onClick={addOption}>➕ Add Option</button>
            <button className="submit-btn" onClick={saveQuestion}>
              {editingQuestionId ? "🔄 Update Question" : "💾 Save Question"}
            </button>
            {editingQuestionId && (
              <button className="cancel-edit-btn" onClick={cancelEditing}>
                ❌ Cancel Edit
              </button>
            )}
          </div>

          <div className="saved-questions">
            <h4>Saved Questions</h4>
            <ul>
              {questions.map((q) => (
                <li key={q.id} className="question-item">
                  <div dangerouslySetInnerHTML={{ __html: q.text }} />
                  {Array.isArray(q.options) && q.options.length > 0 ? (
                    <ul className="option-list">
                      {q.options.map((o, idx) => (
                        <li key={idx} className={o.correct ? "correct-option" : ""}>
                          <strong>{String.fromCharCode(65 + idx)}.</strong>&nbsp;
                          <span dangerouslySetInnerHTML={{ __html: o.text }} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p style={{ fontStyle: "italic", color: "#777" }}>No options added</p>
                  )}
                  <button
                    className="edit-btn"
                    onClick={() => startEditing(q)}
                    title="Edit question"
                  >
                    ✏️ Edit
                  </button>
                  <button
                    className="delete-btn"
                    onClick={() => confirmDelete(q)}
                    title="Delete question"
                  >
                    🗑️ Delete
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {/* Confirm Delete Modal */}
      {showConfirm && (
        <ConfirmModal
          message="Are you sure you want to delete this question?"
          onConfirm={deleteQuestion}
          onCancel={cancelDelete}
        />
      )}
    </div>
  );
}
