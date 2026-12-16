import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { api, errorMessage } from "../api";
import { Badge, Empty, Field, Modal, Notice, PageHeader } from "../components/ui";
import { ROLE_LABEL } from "../lib/constants";
import {
  passwordRules, validateConfirm, validateFullName, validateMobile,
  validatePassword, validateUsername,
} from "../lib/validators";

const EMPTY = { full_name: "", username: "", mobile: "", role: "waiter", password: "", confirm_password: "" };

export default function Staff() {
  const [staff, setStaff] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [touched, setTouched] = useState({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = () => api.get("/staff/users/").then((r) => setStaff(r.data)).catch((e) => setMsg({ type: "error", text: errorMessage(e) }));
  useEffect(() => { load(); }, []);

  const errors = {
    full_name: validateFullName(form.full_name),
    username: validateUsername(form.username),
    mobile: validateMobile(form.mobile),
    password: validatePassword(form.password),
    confirm_password: validateConfirm(form.password, form.confirm_password),
  };
  const valid = Object.values(errors).every((e) => !e);
  const err = (k) => touched[k] && errors[k];

  const createStaff = async (e) => {
    e.preventDefault();
    setTouched(Object.fromEntries(Object.keys(errors).map((k) => [k, true])));
    if (!valid) return;
    setSaving(true);
    try {
      await api.post("/staff/users/", { ...form, mobile: form.mobile.replace(/[\s-]/g, "").slice(-10) });
      setShowAdd(false);
      setForm(EMPTY);
      setTouched({});
      setMsg({ type: "success", text: "Staff account created." });
      load();
    } catch (e2) {
      setMsg({ type: "error", text: errorMessage(e2) });
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (member) => {
    try {
      await api.patch(`/staff/users/${member.id}/`, { is_active: !member.is_active });
      load();
    } catch (e2) {
      setMsg({ type: "error", text: errorMessage(e2) });
    }
  };

  const remove = async (member) => {
    if (!window.confirm(`Delete the account for ${member.full_name || member.username}?`)) return;
    try {
      await api.delete(`/staff/users/${member.id}/`);
      load();
    } catch (e2) {
      setMsg({ type: "error", text: errorMessage(e2) });
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Staff"
        subtitle="Create accounts for waiters, cashiers, chefs and caretakers."
        actions={<button className="btn btn-gold" onClick={() => setShowAdd(true)}>+ Create staff account</button>}
      />
      <Notice msg={msg} onClose={() => setMsg(null)} />

      <div className="card table-card">
        {staff.length === 0 ? <Empty text="No staff accounts yet." /> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th>Username</th><th>Mobile</th><th>Role</th><th>Access</th><th></th></tr>
              </thead>
              <tbody>
                {staff.map((m) => (
                  <tr key={m.id}>
                    <td><strong>{m.full_name || "-"}</strong></td>
                    <td className="mono">{m.username}</td>
                    <td className="mono">{m.mobile || "-"}</td>
                    <td>{ROLE_LABEL[m.role]}</td>
                    <td>
                      <button className="toggle" data-on={m.is_active} onClick={() => toggleActive(m)}>
                        <span /> {m.is_active ? "Active" : "Disabled"}
                      </button>
                    </td>
                    <td className="right">
                      <button className="btn btn-danger btn-sm" onClick={() => remove(m)}><Trash2 size={14} /> Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showAdd && (
        <Modal title="Create staff account" onClose={() => setShowAdd(false)} wide>
          <form className="form" onSubmit={createStaff}>
            <div className="grid-2">
              <Field label="Full name" error={err("full_name")}>
                <input value={form.full_name} onBlur={() => setTouched({ ...touched, full_name: true })}
                       onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </Field>
              <Field label="Username" error={err("username")}>
                <input value={form.username} onBlur={() => setTouched({ ...touched, username: true })}
                       onChange={(e) => setForm({ ...form, username: e.target.value })} />
              </Field>
            </div>
            <div className="grid-2">
              <Field label="Mobile number" error={err("mobile")}>
                <input value={form.mobile} inputMode="tel" onBlur={() => setTouched({ ...touched, mobile: true })}
                       onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
              </Field>
              <Field label="Role">
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  {["waiter", "cashier", "chef", "caretaker"].map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                </select>
              </Field>
            </div>
            <div className="grid-2">
              <Field label="Password" error={err("password")}>
                <input type="password" value={form.password} onBlur={() => setTouched({ ...touched, password: true })}
                       onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </Field>
              <Field label="Confirm password" error={err("confirm_password")}>
                <input type="password" value={form.confirm_password}
                       onBlur={() => setTouched({ ...touched, confirm_password: true })}
                       onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} />
              </Field>
            </div>
            <ul className="rules">
              {passwordRules(form.password).map((r) => (
                <li key={r.label} className={r.ok ? "ok" : ""}>{r.ok ? "✓" : "○"} {r.label}</li>
              ))}
            </ul>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowAdd(false)}>Cancel</button>
              <button className="btn btn-gold" disabled={saving}>{saving ? "Creating..." : "Create account"}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
