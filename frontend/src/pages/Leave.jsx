import { useEffect, useState } from "react";
import { api, errorMessage } from "../api";
import { useAuth } from "../auth";
import { Badge, Empty, Field, Modal, Notice, PageHeader, STATUS_TONE } from "../components/ui";

const EMPTY = { leave_type: "casual", start_date: "", end_date: "", reason: "" };

export default function Leave() {
  const { user } = useAuth();
  const isManager = user.role === "manager";
  const [leaves, setLeaves] = useState([]);
  const [filter, setFilter] = useState("pending");
  const [showApply, setShowApply] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState(null);

  const load = () => api.get("/staff/leave/").then((r) => setLeaves(r.data)).catch((e) => setMsg({ type: "error", text: errorMessage(e) }));
  useEffect(() => { load(); }, []);

  const shown = leaves.filter((l) => filter === "all" || l.status === filter);
  const pendingCount = leaves.filter((l) => l.status === "pending").length;

  const apply = async (e) => {
    e.preventDefault();
    try {
      await api.post("/staff/leave/", form);
      setShowApply(false);
      setForm(EMPTY);
      setMsg({ type: "success", text: "Leave request submitted." });
      load();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    }
  };

  const review = async (leave, action) => {
    try {
      await api.post(`/staff/leave/${leave.id}/${action}/`);
      setMsg({ type: "success", text: `Leave ${action === "approve" ? "approved" : "rejected"}.` });
      load();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Leave"
        subtitle={isManager ? "Review and approve leave requests from all staff." : "Apply for leave and track your requests."}
        actions={<button className="btn btn-gold" onClick={() => setShowApply(true)}>+ Apply for leave</button>}
      />
      <Notice msg={msg} onClose={() => setMsg(null)} />

      {isManager && pendingCount > 0 && (
        <div className="alert-banner">
          <span>{pendingCount} leave request{pendingCount > 1 ? "s" : ""} waiting for approval.</span>
        </div>
      )}

      <div className="segmented">
        {[["pending", "Pending"], ["approved", "Approved"], ["rejected", "Rejected"], ["all", "All"]].map(([v, l]) => (
          <button key={v} className={filter === v ? "active" : ""} onClick={() => setFilter(v)}>{l}</button>
        ))}
      </div>

      <div className="card table-card">
        {shown.length === 0 ? <Empty text="No leave requests here." /> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {isManager && <th>Employee</th>}
                  <th>Type</th><th>Dates</th><th>Reason</th><th>Status</th>
                  {isManager && <th></th>}
                </tr>
              </thead>
              <tbody>
                {shown.map((l) => (
                  <tr key={l.id}>
                    {isManager && (
                      <td><strong>{l.employee_name}</strong><div className="muted small">{l.employee_role}</div></td>
                    )}
                    <td>{l.leave_type_label}</td>
                    <td>{l.start_date} → {l.end_date}</td>
                    <td className="muted">{l.reason || "-"}</td>
                    <td><Badge tone={STATUS_TONE[l.status]}>{l.status_label}</Badge></td>
                    {isManager && (
                      <td className="right">
                        {l.status === "pending" && (
                          <div className="inline-actions">
                            <button className="btn btn-gold btn-sm" onClick={() => review(l, "approve")}>Approve</button>
                            <button className="btn btn-danger btn-sm" onClick={() => review(l, "reject")}>Reject</button>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showApply && (
        <Modal title="Apply for leave" onClose={() => setShowApply(false)}>
          <form className="form" onSubmit={apply}>
            <Field label="Leave type">
              <select value={form.leave_type} onChange={(e) => setForm({ ...form, leave_type: e.target.value })}>
                <option value="casual">Casual Leave</option><option value="sick">Sick Leave</option>
                <option value="annual">Annual Leave</option><option value="unpaid">Unpaid Leave</option>
              </select>
            </Field>
            <div className="grid-2">
              <Field label="From">
                <input type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
              </Field>
              <Field label="To">
                <input type="date" required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
              </Field>
            </div>
            <Field label="Reason">
              <textarea rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            </Field>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowApply(false)}>Cancel</button>
              <button className="btn btn-gold">Submit request</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
