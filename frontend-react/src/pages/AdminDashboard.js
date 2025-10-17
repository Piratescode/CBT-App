import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api"; // ✅ use your axios wrapper

// Pages
import DashboardHome from "./DashboardHome";
import RegisterStudent from "./RegisterStudent";
import Classes from "./Classes";
import QuestionBank from "./QuestionBank";
import CreateExam from "./CreateExam";
import StartExams from "./StartExams";
import MonitorExams from "./MonitorExams";
import ManageExams from "./ManageExams";
import EndExams from "./EndExams";
import Reports from "./Reports";

import "./AdminDashboard.css";

export default function AdminDashboard() {
  const [activePage, setActivePage] = useState("dashboard");
  const navigate = useNavigate();

  // ✅ Check login & token validity on mount
  useEffect(() => {
    const token = localStorage.getItem("access");
    if (!token) {
      navigate("/admin-login");
      return;
    }

    const verifyToken = async () => {
      try {
        // test call (can be any endpoint that requires auth)
        await API.get("sessions/");
      } catch (err) {
        console.error("Token invalid or expired:", err);
        localStorage.clear();
        navigate("/admin-login");
      }
    };

    verifyToken();
  }, [navigate]);

  // ✅ Logout
  const handleLogout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    navigate("/admin-login");
  };

  // Sidebar nav item
  const navItem = (key, label) => (
    <div
      key={key}
      onClick={() => setActivePage(key)}
      className={`nav-link ${activePage === key ? "active" : ""}`}
    >
      {label}
    </div>
  );

  // Render main content
  const renderPage = () => {
    switch (activePage) {
      case "dashboard": return <DashboardHome />;
      case "register": return <RegisterStudent />;
      case "classes": return <Classes />;
      case "questions": return <QuestionBank />;
      case "createExam": return <CreateExam />;
      case "startExams": return <StartExams />;
      case "monitorExams": return <MonitorExams />;
      case "manageExams": return <ManageExams />;
      case "endExams": return <EndExams />;
      case "reports": return <Reports />;
      default: return <DashboardHome />;
    }
  };

  return (
    <div style={{ display: "flex", height: "100vh" }}>
      {/* Sidebar */}
      <aside
        style={{
          width: "240px",
          background: "#1e293b",
          color: "#fff",
          display: "flex",
          flexDirection: "column",
          padding: "16px",
        }}
      >
        <h2 style={{ fontSize: "18px", marginBottom: "24px", fontWeight: "600" }}>
          Admin Panel
        </h2>

        <nav style={{ flex: 1, display: "flex", flexDirection: "column", gap: "6px" }}>
          {navItem("dashboard", "Dashboard")}
          {navItem("register", "Register Student")}
          {navItem("classes", "Classes")}
          {navItem("questions", "Question Bank")}
          {navItem("createExam", "Create Exam")}
          {navItem("startExams", "Start Exams")}
          {navItem("monitorExams", "Monitor Exams")}
          {navItem("manageExams", "Manage Exams")}
          {navItem("endExams", "End Exams")}
          {navItem("reports", "Reports")}
        </nav>

        <button
          onClick={handleLogout}
          style={{
            marginTop: "auto",
            background: "#ef4444",
            border: "none",
            color: "#fff",
            padding: "8px",
            borderRadius: "6px",
            cursor: "pointer",
          }}
        >
          Logout
        </button>
      </aside>

      {/* Main Content */}
      <main
        style={{
          flex: 1,
          padding: "20px",
          background: "#f1f5f9",
          overflow: "auto",
        }}
      >
        {renderPage()}
      </main>
    </div>
  );
}
