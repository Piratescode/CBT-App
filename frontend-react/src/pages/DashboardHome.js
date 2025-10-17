import React, { useEffect, useState } from "react";
import API from "../api";

export default function DashboardHome() {
  const [schoolInfo, setSchoolInfo] = useState(null);
  const [form, setForm] = useState({
    school_name: "",
    address: "",
    motto: "",
    badge: null,
    session: "",
    term: "First Term",
  });
  const [editing, setEditing] = useState(false);

  // Fetch school info on load
  useEffect(() => {
    API.get("school-info/")
      .then((res) => {
        if (res.data.length > 0) {
          setSchoolInfo(res.data[0]);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === "badge") {
      setForm({ ...form, badge: files[0] });
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData();
    Object.keys(form).forEach((key) => {
      formData.append(key, form[key]);
    });

    if (schoolInfo) {
      // Update existing info
      API.put(`school-info/${schoolInfo.id}/`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
        .then((res) => {
          setSchoolInfo(res.data);
          setEditing(false);
        })
        .catch((err) => console.error(err));
    } else {
      // Create new
      API.post("school-info/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
        .then((res) => {
          setSchoolInfo(res.data);
        })
        .catch((err) => console.error(err));
    }
  };

  return (
    <div className="dashboard">
      {!schoolInfo || editing ? (
        <form className="card" onSubmit={handleSubmit}>
          <h3>{schoolInfo ? "Edit School Info" : "Setup School Info"}</h3>

          <label>School Name</label>
          <input
            type="text"
            name="school_name"
            value={form.school_name}
            onChange={handleChange}
            required
          />

          <label>Address</label>
          <textarea
            name="address"
            value={form.address}
            onChange={handleChange}
            required
          />

          <label>Motto</label>
          <input
            type="text"
            name="motto"
            value={form.motto}
            onChange={handleChange}
          />

          <label>Badge</label>
          <input type="file" name="badge" onChange={handleChange} />

          <label>Session</label>
          <input
            type="text"
            name="session"
            value={form.session}
            onChange={handleChange}
            placeholder="e.g. 2025/2026"
            required
          />

          <label>Term</label>
          <select name="term" value={form.term} onChange={handleChange}>
            <option value="First Term">First Term</option>
            <option value="Second Term">Second Term</option>
            <option value="Third Term">Third Term</option>
          </select>

          <button type="submit" style={{ marginTop: "12px" }}>
            Save
          </button>
        </form>
      ) : (
        <div className="card" style={{ position: "relative" }}>
          {/* Watermark Badge */}
          {schoolInfo.badge && (
            <img
              src={schoolInfo.badge}
              alt="School Badge"
              className="watermark"
            />
          )}

          <h3>{schoolInfo.school_name}</h3>
          <p>
            <strong>Address:</strong> {schoolInfo.address}
          </p>
          <p>
            <strong>Motto:</strong> {schoolInfo.motto}
          </p>
          <p>
            <strong>Session:</strong> {schoolInfo.session}
          </p>
          <p>
            <strong>Term:</strong> {schoolInfo.term}
          </p>

          <button onClick={() => setEditing(true)}>Edit Info</button>
        </div>
      )}
    </div>
  );
}
