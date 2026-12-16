import { useEffect, useState } from "react";
import { AlertTriangle, Minus, Plus } from "lucide-react";
import { api, errorMessage } from "../api";
import { Badge, Empty, Field, Modal, Notice, PageHeader, Stat } from "../components/ui";

const EMPTY = { name: "", category: "food", unit: "pcs", quantity: "", reorder_level: "", supplier: "" };

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState(null);

  const load = () => api.get("/inventory/").then((r) => setItems(r.data)).catch((e) => setMsg({ type: "error", text: errorMessage(e) }));
  useEffect(() => { load(); }, []);

  const lowCount = items.filter((i) => i.is_low_stock).length;
  const shown = items.filter((i) => filter === "all" || (filter === "low" ? i.is_low_stock : i.category === filter));

  const adjust = async (item, change) => {
    try {
      await api.post(`/inventory/${item.id}/adjust/`, { change });
      load();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    }
  };

  const addItem = async (e) => {
    e.preventDefault();
    try {
      await api.post("/inventory/", form);
      setShowAdd(false);
      setForm(EMPTY);
      setMsg({ type: "success", text: "Stock item added." });
      load();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Remove ${item.name} from inventory?`)) return;
    try {
      await api.delete(`/inventory/${item.id}/`);
      load();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Inventory"
        subtitle="Track stock levels for kitchen, bar and housekeeping."
        actions={<button className="btn btn-gold" onClick={() => setShowAdd(true)}>+ Add stock item</button>}
      />
      <Notice msg={msg} onClose={() => setMsg(null)} />

      <div className="stat-grid three">
        <Stat label="Total items" value={items.length} />
        <Stat label="Low stock" value={lowCount} hint="At or below reorder level" />
        <Stat label="Healthy" value={items.length - lowCount} />
      </div>

      {lowCount > 0 && (
        <div className="alert-banner">
          <AlertTriangle size={18} />
          <span>{lowCount} item{lowCount > 1 ? "s are" : " is"} running low. Restock soon.</span>
          <button className="btn btn-ghost btn-sm" onClick={() => setFilter("low")}>Show low stock</button>
        </div>
      )}

      <div className="chips">
        {[["all", "All"], ["low", "Low stock"], ["food", "Food"], ["beverage", "Beverage"], ["housekeeping", "Housekeeping"], ["maintenance", "Maintenance"]].map(([v, l]) => (
          <button key={v} className={`chip ${filter === v ? "active" : ""}`} onClick={() => setFilter(v)}>{l}</button>
        ))}
      </div>

      <div className="card table-card">
        {shown.length === 0 ? <Empty text="No items match this filter." /> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Item</th><th>Category</th><th>Stock</th><th>Reorder at</th><th>Supplier</th><th>Status</th><th>Adjust</th><th></th></tr>
              </thead>
              <tbody>
                {shown.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td>
                    <td>{item.category_label}</td>
                    <td className="mono">{Number(item.quantity)} {item.unit}</td>
                    <td className="mono">{Number(item.reorder_level)} {item.unit}</td>
                    <td className="muted">{item.supplier || "-"}</td>
                    <td>{item.is_low_stock ? <Badge tone="danger">Low stock</Badge> : <Badge tone="success">In stock</Badge>}</td>
                    <td>
                      <div className="stepper">
                        <button className="icon-btn" onClick={() => adjust(item, -1)} aria-label="Remove one"><Minus size={14} /></button>
                        <button className="icon-btn" onClick={() => adjust(item, 1)} aria-label="Add one"><Plus size={14} /></button>
                        <button className="icon-btn" onClick={() => adjust(item, 10)} title="Add 10">+10</button>
                      </div>
                    </td>
                    <td className="right"><button className="btn btn-danger btn-sm" onClick={() => remove(item)}>Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showAdd && (
        <Modal title="Add stock item" onClose={() => setShowAdd(false)}>
          <form className="form" onSubmit={addItem}>
            <Field label="Item name">
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <div className="grid-2">
              <Field label="Category">
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="food">Food</option><option value="beverage">Beverage</option>
                  <option value="housekeeping">Housekeeping</option><option value="maintenance">Maintenance</option>
                </select>
              </Field>
              <Field label="Unit">
                <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                  <option value="pcs">pcs</option><option value="kg">kg</option><option value="l">litre</option><option value="box">box</option>
                </select>
              </Field>
            </div>
            <div className="grid-2">
              <Field label="Opening quantity">
                <input required type="number" min="0" step="0.01" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
              </Field>
              <Field label="Reorder level">
                <input required type="number" min="0" step="0.01" value={form.reorder_level} onChange={(e) => setForm({ ...form, reorder_level: e.target.value })} />
              </Field>
            </div>
            <Field label="Supplier">
              <input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} />
            </Field>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowAdd(false)}>Cancel</button>
              <button className="btn btn-gold">Save item</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
