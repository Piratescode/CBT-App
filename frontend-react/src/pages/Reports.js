import React, { useState } from "react";
import axios from "axios";
import { Bar, Line, Pie } from "react-chartjs-2";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import "jspdf-autotable";

export default function Reports() {
  const [StudentReport, setStudentReport] = useState(null);
  const [classReport, setClassReport] = useState(null);
  const [examNumber, setExamNumber] = useState("");
  const [classId, setClassId] = useState("");

  const fetchStudentReport = async () => {
    try {
      const res = await axios.get(
        `http://127.0.0.1:8000/api/reports/Student/${examNumber}/`
      );
      setStudentReport(res.data);
    } catch (err) {
      alert("❌ Student not found");
    }
  };

  const fetchClassReport = async () => {
    try {
      const res = await axios.get(
        `http://127.0.0.1:8000/api/reports/class/${classId}/`
      );
      setClassReport(res.data);
    } catch (err) {
      alert("❌ Class not found");
    }
  };

  // Export Student Report
  const exportStudentPDF = () => {
    const doc = new jsPDF();
    doc.text("Student Report", 14, 15);
    doc.text(`Exam Number: ${StudentReport.Student.exam_number}`, 14, 25);
    doc.text(`Name: ${StudentReport.Student.full_name}`, 14, 35);
    doc.autoTable({
      head: [["Subject", "CA1", "CA2", "Exam", "Total"]],
      body: StudentReport.Student.subjects.map((s) => [
        s.subject,
        s.ca1_score,
        s.ca2_score,
        s.exam_score,
        s.total,
      ]),
      startY: 45,
    });
    doc.save("Student_report.pdf");
  };

  const exportStudentExcel = () => {
    const ws = XLSX.utils.json_to_sheet(StudentReport.Student.subjects);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Student Report");
    XLSX.writeFile(wb, "Student_report.xlsx");
  };

  // Export Class Report
  const exportClassPDF = () => {
    const doc = new jsPDF();
    doc.text(`Class Report - ${classReport.class}`, 14, 15);
    classReport.results.forEach((c, i) => {
      doc.text(
        `${i + 1}. ${c.full_name} (${c.exam_number})`,
        14,
        25 + i * 60
      );
      doc.autoTable({
        head: [["Subject", "CA1", "CA2", "Exam", "Total"]],
        body: c.subjects.map((s) => [
          s.subject,
          s.ca1,
          s.ca2,
          s.exam,
          s.total,
        ]),
        startY: 35 + i * 60,
      });
    });
    doc.save("class_report.pdf");
  };

  const exportClassExcel = () => {
    const all = [];
    classReport.results.forEach((c) => {
      c.subjects.forEach((s) => {
        all.push({
          ExamNumber: c.exam_number,
          Name: c.full_name,
          Subject: s.subject,
          CA1: s.ca1,
          CA2: s.ca2,
          Exam: s.exam,
          Total: s.total,
        });
      });
    });
    const ws = XLSX.utils.json_to_sheet(all);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Class Report");
    XLSX.writeFile(wb, "class_report.xlsx");
  };

  // Chart Data
  const chartData = classReport
    ? {
        labels: [...new Set(classReport.results.flatMap((c) => c.subjects.map((s) => s.subject)))],
        datasets: [
          {
            label: "Average Performance",
            data: (() => {
              const subjectScores = {};
              classReport.results.forEach((c) => {
                c.subjects.forEach((s) => {
                  if (!subjectScores[s.subject]) subjectScores[s.subject] = [];
                  subjectScores[s.subject].push(s.total);
                });
              });
              return Object.keys(subjectScores).map(
                (subj) =>
                  subjectScores[subj].reduce((a, b) => a + b, 0) /
                  subjectScores[subj].length
              );
            })(),
            backgroundColor: "rgba(75,192,192,0.6)",
          },
        ],
      }
    : null;

  return (
    <div className="page-container">
      <h2>Reports</h2>

      {/* Student Report */}
      <div className="form-section">
        <h4>Student Report</h4>
        <input
          type="text"
          placeholder="Enter Exam Number"
          value={examNumber}
          onChange={(e) => setExamNumber(e.target.value)}
        />
        <button onClick={fetchStudentReport}>Fetch</button>
        {StudentReport && (
          <div>
            <h5>{StudentReport.Student.full_name}</h5>
            {StudentReport.not_written.length > 0 && (
              <p style={{ color: "red" }}>
                Didn’t write: {StudentReport.not_written.join(", ")}
              </p>
            )}
            <button onClick={exportStudentPDF}>⬇️ PDF</button>
            <button onClick={exportStudentExcel}>⬇️ Excel</button>
          </div>
        )}
      </div>

      {/* Class Report */}
      <div className="form-section">
        <h4>Class Report</h4>
        <input
          type="text"
          placeholder="Enter Class ID"
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
        />
        <button onClick={fetchClassReport}>Fetch</button>
        {classReport && (
          <div>
            <h5>{classReport.class}</h5>
            {classReport.results.map((c) => (
              <div key={c.exam_number}>
                <strong>{c.full_name} ({c.exam_number})</strong>
                {c.not_written.length > 0 && (
                  <p style={{ color: "red" }}>
                    Didn’t write: {c.not_written.join(", ")}
                  </p>
                )}
              </div>
            ))}
            <button onClick={exportClassPDF}>⬇️ PDF</button>
            <button onClick={exportClassExcel}>⬇️ Excel</button>
            {chartData && <Bar data={chartData} />}
          </div>
        )}
      </div>
    </div>
  );
}
