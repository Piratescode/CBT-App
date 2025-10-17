import React, { useEffect, useState } from "react";
import axios from "axios";
import API from "../api"; // Ensure this has baseURL = "http://127.0.0.1:8000/api/"
import "./RegisterStudent.css";

export default function RegisterStudent() {
  const [form, setForm] = useState({
    surname: "",
    firstname: "",
    othernames: "",
    gender: "",
    school_class: "",
    passport: "",
  });

  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState(null);

  // 🟢 Load classes from API
  useEffect(() => {
    API.get("classes/")
      .then((res) => setClasses(res.data))
      .catch((err) => console.error("Error loading classes:", err));
  }, []);

  // 🟡 Handle text and select inputs
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // 🟣 Handle passport upload
  const handleFileChange = (e) => {
    setForm({ ...form, passport: e.target.files[0] });
  };

  // 🟠 Handle single student registration
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const formData = new FormData();
      Object.keys(form).forEach((key) => {
        formData.append(key, form[key]);
      });

      const res = await API.post("students/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setMessage(`✅ Student Registered: ${res.data.exam_number}`);
      setForm({
        surname: "",
        firstname: "",
        othernames: "",
        gender: "",
        school_class: "",
        passport: "",
      });
    } catch (err) {
      console.error("Registration error:", err);
      setMessage("❌ Error registering Student.");
    } finally {
      setLoading(false);
    }
  };

  // 🔵 Handle bulk upload
  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return setMessage("Please select a file first.");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await API.post("students/bulk-upload/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setMessage(
        `✅ Bulk upload successful. Created: ${res.data.created.join(", ")}`
      );
    } catch (err) {
      console.error("Upload error:", err);
      setMessage("❌ Upload failed.");
    }
  };

  return (
    <>
      {/* Single Registration */}
      <div className="page-container">
        <h2>Register Student</h2>
        <form onSubmit={handleSubmit} className="student-form">
          <input
            type="text"
            name="surname"
            placeholder="Surname"
            value={form.surname}
            onChange={handleChange}
            required
          />
          <input
            type="text"
            name="firstname"
            placeholder="First Name"
            value={form.firstname}
            onChange={handleChange}
            required
          />
          <input
            type="text"
            name="othernames"
            placeholder="Other Names"
            value={form.othernames}
            onChange={handleChange}
          />
          <select
            name="gender"
            value={form.gender}
            onChange={handleChange}
            required
          >
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
          <select
            name="school_class"
            value={form.school_class}
            onChange={handleChange}
            required
          >
            <option value="">Select Class</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.code}
              </option>
            ))}
          </select>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
          />
          <button type="submit" disabled={loading}>
            {loading ? "Registering..." : "Register"}
          </button>
        </form>
      </div>

      {/* Bulk Upload */}
      <div className="page-container">
        <h2>Bulk Upload Students</h2>
        <form onSubmit={handleUpload} className="student-form">
          <input
            type="file"
            accept=".csv,.xlsx"
            onChange={(e) => setFile(e.target.files[0])}
          />
          <button type="submit">Upload</button>
        </form>
        <a href="/templates/students_template.csv" download>
          Download Template
        </a>
      </div>

      {message && <p>{message}</p>}
    </>
  );
}
