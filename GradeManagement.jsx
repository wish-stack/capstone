import React, { useEffect, useState, useRef } from "react";
import "./GradeManagement.css";

const STORAGE_KEY = "grades_local_v2";

const initialData = [
  { id: 1, grade_name: "Grade 7", type: "Student" },
  { id: 2, grade_name: "Grade 8", type: "Student" },
  { id: 3, grade_name: "Grade 9", type: "Student" },
  { id: 4, grade_name: "Grade 10", type: "Student" },
  { id: 5, grade_name: "Grade 11", type: "Student" },
  { id: 6, grade_name: "Grade 12", type: "Student" },
];

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialData;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : initialData;
  } catch {
    return initialData;
  }
}

function writeStorage(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export default function GradeManagement() {
  const [grades, setGrades] = useState(() => readStorage());
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ grade_name: "", type: "Student" });
  const fileInputRef = useRef();

  useEffect(() => {
    writeStorage(grades);
  }, [grades]);

  const filtered = grades.filter((g) =>
    (g.grade_name || "").toLowerCase().includes(query.toLowerCase()) ||
    (g.type || "").toLowerCase().includes(query.toLowerCase())
  );

  const handleAdd = () => {
    setEditing(null);
    setForm({ grade_name: "", type: "Student" });
    setShowForm(true);
  };

  const handleEditStart = (g) => {
    setEditing(g.id);
    setForm({ grade_name: g.grade_name, type: g.type });
    setShowForm(true);
  };

  const handleDelete = (id) => {
    if (!window.confirm("Delete this grade?")) return;
    setGrades((prev) => prev.filter((x) => x.id !== id));
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const name = form.grade_name.trim();
    if (!name) return alert("Grade name required");

    if (editing) {
      setGrades((prev) => prev.map((g) => (g.id === editing ? { ...g, ...form } : g)));
    } else {
      const nextId = grades.reduce((m, x) => Math.max(m, x.id), 0) + 1;
      setGrades((prev) => [...prev, { id: nextId, ...form }]);
    }

    setShowForm(false);
    setEditing(null);
    setForm({ grade_name: "", type: "Student" });
  };

  // Bulk CSV upload (expects header: grade_name,type)
  const handleFileUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target.result;
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length === 0) return alert("Empty file");

      const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
      const idxName = header.indexOf("grade_name");
      const idxType = header.indexOf("type");

      if (idxName === -1) {
        return alert("CSV must include header column: grade_name");
      }

      const newRows = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.trim());
        const grade_name = cols[idxName] || "";
        if (!grade_name) continue;
        const type = idxType >= 0 ? (cols[idxType] || "Student") : "Student";
        newRows.push({ grade_name, type });
      }

      if (newRows.length === 0) return alert("No valid rows found");

      setGrades((prev) => {
        const start = prev.reduce((m, x) => Math.max(m, x.id), 0) + 1;
        const toAdd = newRows.map((r, i) => ({ id: start + i, ...r }));
        return [...prev, ...toAdd];
      });

      alert(`Imported ${newRows.length} rows`);
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.readAsText(file);
  };

  const onFileChange = (e) => {
    const f = e.target.files && e.target.files[0];
    handleFileUpload(f);
  };

  const handleExport = () => {
    const header = ["grade_name", "type"];
    const rows = grades.map((g) => [g.grade_name, g.type]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${(c||"").replace(/"/g,'""')}"`).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "grades_export.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadTemplate = () => {
    const csv = "grade_name,type\r\nGrade 7,Student";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "grades_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="gm-root">
      <aside className="gm-sidebar">
        <div className="brand">
          <div className="logo">📘</div>
          <div className="brand-txt">Student<br/>Discipline System</div>
        </div>

        <nav className="menu">
          <div className="menu-item">Dashboard</div>
          <div className="menu-item">Student/ Incident Management</div>
          <div className="menu-item">Violation Management</div>
          <div className="menu-item">Sanction Management</div>
          <div className="menu-item">Department Management</div>
          <div className="menu-item active">Grade Management</div>
          <div className="menu-item">Section Management</div>
          <div className="menu-item">Strand Management</div>
          <div className="menu-item">User Management</div>
          <div className="menu-item">Report Management</div>
        </nav>
      </aside>

      <main className="gm-main">
        <header className="gm-header">
          <h2>Grade Management</h2>
          <div className="gm-actions">
            <div className="search">
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search..." />
              <button className="icon-btn">🔍</button>
            </div>
            <button className="btn brown" onClick={handleAdd}>+ Add</button>
            <label className="btn brown-outline" htmlFor="bulk-file">📁 Bulk Upload</label>
            <input id="bulk-file" ref={fileInputRef} type="file" accept=".csv,text/csv" onChange={onFileChange} style={{display: "none"}} />
            <button className="btn brown-outline" onClick={handleExport}>⇩ Export</button>
            <button className="btn small" onClick={handleDownloadTemplate}>📄 Download Template</button>
          </div>
        </header>

        <section className="gm-table-wrap">
          <table className="gm-table">
            <thead>
              <tr>
                <th>Grade</th>
                <th>Type</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr className="empty">
                  <td colSpan="3">No results</td>
                </tr>
              ) : (
                filtered.map((g) => (
                  <tr key={g.id}>
                    <td>{g.grade_name}</td>
                    <td>{g.type}</td>
                    <td className="actions-col">
                      <button title="Edit" onClick={() => handleEditStart(g)} className="icon small">✎</button>
                      <button title="Delete" onClick={() => handleDelete(g.id)} className="icon small">🗑️</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        {showForm && (
          <div className="gm-form-backdrop" onClick={() => { setShowForm(false); setEditing(null); }}>
            <form className="gm-form" onSubmit={handleFormSubmit} onClick={(e)=>e.stopPropagation()}>
              <h3>{editing ? "Edit Grade" : "Add Grade"}</h3>
              <label>Grade name</label>
              <input name="grade_name" value={form.grade_name} onChange={(e)=>setForm({...form, grade_name:e.target.value})} />
              <label>Type</label>
              <select name="type" value={form.type} onChange={(e)=>setForm({...form, type:e.target.value})}>
                <option>Student</option>
                <option>Teacher</option>
                <option>Admin</option>
              </select>
              <div className="form-actions">
                <button type="submit" className="btn brown">{editing ? "Update" : "Add"}</button>
                <button type="button" className="btn" onClick={()=>{ setShowForm(false); setEditing(null); }}>Cancel</button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
