import React from "react";

export default function Header({ onLogout }) {
  return (
    <header className="header">
      <div className="school-info">
        <strong>Example School</strong> — Admin Panel
      </div>
      <button
        onClick={onLogout}
        className="logout-btn"
      >
        Logout
      </button>
    </header>
  );
}
