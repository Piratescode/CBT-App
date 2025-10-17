import React from "react";
import { NavLink } from "react-router-dom";
import "./Sidebar.css";

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <h2 className="logo">Admin Panel</h2>
      <nav className="nav">
        <NavLink to="/admin" end className={({ isActive }) => isActive ? "nav-link active-link" : "nav-link"}>
          Dashboard
        </NavLink>
        <NavLink to="/register-Student" className={({ isActive }) => isActive ? "nav-link active-link" : "nav-link"}>
          Register Student
        </NavLink>
        <NavLink to="/classes" className={({ isActive }) => isActive ? "nav-link active-link" : "nav-link"}>
          Classes
        </NavLink>
        <NavLink to="/question-bank" className={({ isActive }) => isActive ? "nav-link active-link" : "nav-link"}>
          Question Bank
        </NavLink>
        <NavLink to="/create-exam" className={({ isActive }) => isActive ? "nav-link active-link" : "nav-link"}>
          Create Exam
        </NavLink>
        <NavLink to="/manage-exams" className={({ isActive }) => isActive ? "nav-link active-link" : "nav-link"}>
          Manage Exams
        </NavLink>
        <NavLink to="/end-exams" className={({ isActive }) => isActive ? "nav-link active-link" : "nav-link"}>
          End Exams
        </NavLink>
        <NavLink to="/reports" className={({ isActive }) => isActive ? "nav-link active-link" : "nav-link"}>
          Reports
        </NavLink>
      </nav>
    </aside>
  );
}
