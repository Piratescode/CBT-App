import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// API setup
import API from "./api";

// Student Pages
import LoginPage from "./pages/LoginPage";
import ExamPage from "./pages/ExamPage";

// Admin Pages
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import RegisterStudent from "./pages/RegisterStudent";
import ClassesPage from "./pages/Classes";
import QuestionBank from "./pages/QuestionBank";
import CreateExam from "./pages/CreateExam";
import ManageExams from "./pages/ManageExams";
import EndExams from "./pages/EndExams";
import Reports from "./pages/Reports";

// Protected Route Wrapper
function PrivateRoute({ children }) {
  const token = localStorage.getItem("access");
  return token ? children : <Navigate to="/admin-login" replace />;
}

const RequireAuth = ({ children }) => {
  const token = localStorage.getItem("access");
  return token ? children : <Navigate to="/admin-login" />;
};

export default function App() {
  useEffect(() => {
    // No CSRF needed for JWT auth
  }, []);

  return (
    <BrowserRouter>
      <div
        style={{
          height: "100vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <Routes>
            {/* Student-facing routes */}
            <Route path="/" element={<LoginPage />} />
            <Route path="/exam" element={<ExamPage />} />

            {/* Admin login route */}
            <Route path="/admin-login" element={<AdminLogin />} />

            {/* Admin-facing routes */}
            <Route
              path="/admin"
              element={
                <RequireAuth>
                  <AdminDashboard />
                </RequireAuth>
              }
            />
            <Route
              path="/register-Student"
              element={
                <PrivateRoute>
                  <RegisterStudent />
                </PrivateRoute>
              }
            />
            <Route
              path="/classes"
              element={
                <PrivateRoute>
                  <ClassesPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/question-bank"
              element={
                <PrivateRoute>
                  <QuestionBank />
                </PrivateRoute>
              }
            />
            <Route
              path="/create-exam"
              element={
                <PrivateRoute>
                  <CreateExam />
                </PrivateRoute>
              }
            />
            <Route
              path="/manage-exams"
              element={
                <PrivateRoute>
                  <ManageExams />
                </PrivateRoute>
              }
            />
            <Route
              path="/end-exams"
              element={
                <PrivateRoute>
                  <EndExams />
                </PrivateRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <PrivateRoute>
                  <Reports />
                </PrivateRoute>
              }
            />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}
