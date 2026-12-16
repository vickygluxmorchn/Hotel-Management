import { useEffect, useState } from "react";
import { ImagePlus, Trash2, Ban, CheckCircle2 } from "lucide-react";
import { api, errorMessage } from "../api";
import { useAuth } from "../auth";
import { Badge, Empty, Field, Modal, Notice, PageHeader } from "../components/ui";
import { FALLBACK_IMG, money } from "../lib/constants";

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "starter", label: "Starters" },
  { value: "main", label: "Main Course" },
  { value: "dessert", label: "Desserts" },
  { value: "beverage", label: "Beverages" },
  { value: "breakfast", label: "Breakfast" },
];
const EMPTY = { name: "", category: "main", price: "", description: "", image: null, image_url: "" };

export default function Menu() {
  const { user } = useAuth();
  const canEdit = ["manager", "chef"].includes(user.role);
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState(EMPTY);
  const [preview, setPreview] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = () => api.get("/menu/").then((r) => setItems(r.data)).catch((e) => setMsg({ type: "error", text: errorMessage(e) }));
  useEffect(() => { load(); }, []);

  const shown = items.filter((i) => filter === "all" || i.category === filter);

  const onImage = (file) => {
    setForm({ ...form, image: file });
    setPreview(file ? URL.createObjectURL(file) : "");
  };

  const addItem = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("name", form.name);
      fd.append("category", form.category);
      fd.append("price", form.price);
      fd.append("description", form.description);
      if (form.image) fd.append("image", form.image);
      await api.post("/menu/", fd);
      setShowAdd(false);
      setForm(EMPTY);
      setPreview("");
      setMsg({ type: "success", text: "Menu item added." });
      load();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (item) => {
    try {
      await api.post(`/menu/${item.id}/toggle/`);
      load();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;
    try {
      await api.delete(`/menu/${item.id}/`);
      setMsg({ type: "success", text: "Menu item deleted." });
      load();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Menu"
        subtitle="Dishes, beverages and breakfast. Mark items unavailable when the kitchen runs out."
        actions={canEdit && <button className="btn btn-gold" onClick={() => setShowAdd(true)}>+ Add item</button>}
      />
      <Notice msg={msg} onClose={() => setMsg(null)} />

      <div className="chips">
        {CATEGORIES.map((c) => (
          <button key={c.value} className={`chip ${filter === c.value ? "active" : ""}`} onClick={() => setFilter(c.value)}>
            {c.label}
          </button>
        ))}
      </div>

      {shown.length === 0 ? <Empty text="No items in this category yet." /> : (
        <div className="menu-grid">
          {shown.map((item) => (
            <div className={`card menu-card ${item.is_available ? "" : "is-unavailable"}`} key={item.id}>
              <div className="menu-img">
                <img src={item.image_display || FALLBACK_IMG} alt={item.name}
                     onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }} />
                <Badge tone={item.is_available ? "success" : "danger"}>
                  {item.is_available ? "Available" : "Unavailable"}
                </Badge>
              </div>
              <div className="menu-body">
                <p className="eyebrow">{item.category_label}</p>
                <h3>{item.name}</h3>
                <p className="muted small">{item.description}</p>
                <div className="row-between">
                  <strong className="price">{money(item.price)}</strong>
                </div>
                {canEdit && (
                  <div className="menu-actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => toggle(item)}>
                      {item.is_available ? <><Ban size={14} /> Unavailable</> : <><CheckCircle2 size={14} /> Mark available</>}
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(item)}>
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <Modal title="Add menu item" onClose={() => setShowAdd(false)}>
          <form className="form" onSubmit={addItem}>
            <Field label="Dish name">
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <div className="grid-2">
              <Field label="Category">
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.slice(1).map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </Field>
              <Field label="Price (₹)">
                <input required type="number" min="1" step="0.01" value={form.price}
                       onChange={(e) => setForm({ ...form, price: e.target.value })} />
              </Field>
            </div>
            <Field label="Description">
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <label className="upload">
              {preview ? <img src={preview} alt="Preview" /> : (
                <span><ImagePlus size={22} /> Click to upload a dish photo (JPG/PNG)</span>
              )}
              <input type="file" accept="image/*" hidden onChange={(e) => onImage(e.target.files[0])} />
            </label>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowAdd(false)}>Cancel</button>
              <button className="btn btn-gold" disabled={saving}>{saving ? "Saving..." : "Add to menu"}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
