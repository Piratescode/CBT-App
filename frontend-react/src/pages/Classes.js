import React, { useEffect, useState } from "react";
import axios from "axios";
import "./Classes.css";

export default function ClassesPage() {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [Students, setStudents] = useState([]);

  // Modals
  const [showClassModal, setShowClassModal] = useState(false);
  const [newClass, setNewClass] = useState("");
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [newSubject, setNewSubject] = useState("");

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      const res = await axios.get("http://127.0.0.1:8000/api/classes/");
      setClasses(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadDetails = async (cls) => {
    setSelectedClass(cls);
    try {
      const subs = await axios.get(
        `http://127.0.0.1:8000/api/classes/${cls.id}/subjects/`
      );
      const cands = await axios.get(
        `http://127.0.0.1:8000/api/classes/${cls.id}/Students/`
      );
      setSubjects(subs.data);
      setStudents(cands.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddClass = async () => {
    if (!newClass) return;
    try {
      await axios.post("http://127.0.0.1:8000/api/classes/", {
        code: newClass,
      });
      setNewClass("");
      setShowClassModal(false);
      loadClasses();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddSubject = async () => {
    if (!newSubject || !selectedClass) return;
    try {
      await axios.post("http://127.0.0.1:8000/api/subjects/", {
        name: newSubject,
        class_ids: [selectedClass.id], // ✅ important
      });
      setShowSubjectModal(false);
      setNewSubject("");
      loadDetails(selectedClass); // refresh subjects
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="page-container">
      <h2>Classes</h2>
      <button onClick={() => setShowClassModal(true)}>+ Add Class</button>
      <div className="class-list">
        {classes.map((cls) => (
          <button
            key={cls.id}
            onClick={() => loadDetails(cls)}
            className={selectedClass?.id === cls.id ? "active-class" : ""}
          >
            {cls.code}
          </button>
        ))}
      </div>

      {selectedClass && (
        <div className="class-details">
          <h3>Class: {selectedClass.code}</h3>

          <section>
            <h4>Subjects</h4>
            <ul>
              {subjects.map((s) => (
                <li key={s.id}>{s.name}</li>
              ))}
            </ul>
            <button onClick={() => setShowSubjectModal(true)}>+ Add Subject</button>
          </section>

          <section>
            <h4>Students</h4>
            <table>
              <thead>
                <tr>
                  <th>Exam No</th>
                  <th>Name</th>
                  <th>Gender</th>
                </tr>
              </thead>
              <tbody>
                {Students.map((c) => (
                  <tr key={c.id}>
                    <td>{c.exam_number}</td>
                    <td>
                      {c.surname} {c.firstname}
                    </td>
                    <td>{c.gender}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* Add Class Modal */}
      {showClassModal && (
        <div className="modal">
          <div className="modal-content">
            <h3>Add Class</h3>
            <input
              type="text"
              placeholder="e.g. JSS1A"
              value={newClass}
              onChange={(e) => setNewClass(e.target.value)}
            />
            <div className="modal-actions">
              <button onClick={handleAddClass}>Save</button>
              <button onClick={() => setShowClassModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Subject Modal */}
      {showSubjectModal && (
        <div className="modal">
          <div className="modal-content">
            <h3>Add Subject</h3>
            <input
              type="text"
              placeholder="Subject name"
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
            />
            <div className="modal-actions">
              <button onClick={handleAddSubject}>Save</button>
              <button onClick={() => setShowSubjectModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
