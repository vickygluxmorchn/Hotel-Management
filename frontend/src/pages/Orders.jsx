import { useEffect, useState } from "react";
import { api, errorMessage } from "../api";
import { useAuth } from "../auth";
import { Badge, Empty, Field, Modal, Notice, PageHeader, Stat, STATUS_TONE } from "../components/ui";
import { money } from "../lib/constants";

const NEXT_ACTIONS = {
  chef: { pending: [["preparing", "Start cooking"]], preparing: [["ready", "Mark ready"]] },
  waiter: { ready: [["served", "Mark served"]], pending: [["cancelled", "Cancel"]] },
  manager: {
    pending: [["preparing", "Start"]], preparing: [["ready", "Ready"]],
    ready: [["served", "Served"]], served: [], cancelled: [],
  },
};

export default function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [cart, setCart] = useState({});
  const [tableNo, setTableNo] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [paying, setPaying] = useState(null);
  const [method, setMethod] = useState("cash");
  const [filter, setFilter] = useState("open");
  const [msg, setMsg] = useState(null);

  const load = async () => {
    try {
      const [o, m] = await Promise.all([api.get("/orders/"), api.get("/menu/")]);
      setOrders(o.data);
      setMenu(m.data);
    } catch (e) {
      setMsg({ type: "error", text: errorMessage(e) });
    }
  };
  useEffect(() => { load(); }, []);

  const totalOrders = orders.length;
  const revenue = orders.filter((o) => o.status === "paid").reduce((s, o) => s + Number(o.total), 0);
  const shown = orders.filter((o) => {
    if (filter === "open") return !["paid", "cancelled"].includes(o.status);
    if (filter === "paid") return o.status === "paid";
    return true;
  });

  const cartItems = Object.entries(cart).filter(([, q]) => q > 0);
  const cartTotal = cartItems.reduce((sum, [id, q]) => {
    const item = menu.find((m) => String(m.id) === id);
    return sum + (item ? Number(item.price) * q : 0);
  }, 0);

  const placeOrder = async (e) => {
    e.preventDefault();
    try {
      await api.post("/orders/", {
        table_no: tableNo,
        order_items: cartItems.map(([id, quantity]) => ({ menu_item: Number(id), quantity })),
      });
      setShowNew(false);
      setCart({});
      setTableNo("");
      setMsg({ type: "success", text: "Order sent to the kitchen." });
      load();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    }
  };

  const setStatus = async (order, status) => {
    try {
      await api.post(`/orders/${order.id}/status/`, { status });
      load();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    }
  };

  const collect = async () => {
    try {
      await api.post(`/orders/${paying.id}/pay/`, { payment_method: method });
      setPaying(null);
      setMsg({ type: "success", text: `Payment of ${money(paying.total)} received.` });
      load();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    }
  };

  const actionsFor = (order) => {
    const role = user.role;
    const list = [...(NEXT_ACTIONS[role]?.[order.status] || [])];
    return list;
  };

  const canOrder = ["manager", "waiter"].includes(user.role);
  const canPay = ["manager", "cashier"].includes(user.role);

  return (
    <div className="page">
      <PageHeader
        title="Orders"
        subtitle="Dine-in and room-service orders from the floor to the kitchen to the till."
        actions={canOrder && <button className="btn btn-gold" onClick={() => setShowNew(true)}>+ New order</button>}
      />
      <Notice msg={msg} onClose={() => setMsg(null)} />

      {user.role === "manager" && (
        <div className="stat-grid three">
          <Stat label="Total orders" value={totalOrders} />
          <Stat label="Revenue collected" value={money(revenue)} />
          <Stat label="Open orders" value={orders.filter((o) => !["paid", "cancelled"].includes(o.status)).length} />
        </div>
      )}

      <div className="segmented">
        {[["open", "Open"], ["paid", "Paid"], ["all", "All"]].map(([v, l]) => (
          <button key={v} className={filter === v ? "active" : ""} onClick={() => setFilter(v)}>{l}</button>
        ))}
      </div>

      {shown.length === 0 ? <Empty text="No orders here yet." /> : (
        <div className="order-grid">
          {shown.map((order) => (
            <div className="card order-card" key={order.id}>
              <div className="row-between">
                <div>
                  <p className="mono muted small">{order.order_number}</p>
                  <h3>Table {order.table_no}</h3>
                </div>
                <Badge tone={STATUS_TONE[order.status]}>{order.status_label}</Badge>
              </div>
              <ul className="order-items">
                {order.items.map((it) => (
                  <li key={it.id}><span>{it.quantity} × {it.name}</span><span>{money(it.subtotal)}</span></li>
                ))}
              </ul>
              <div className="row-between total-line">
                <span className="muted">Waiter: {order.waiter_name}</span>
                <strong>{money(order.total)}</strong>
              </div>
              <div className="order-actions">
                {actionsFor(order).map(([value, label]) => (
                  <button key={value} className={`btn btn-sm ${value === "cancelled" ? "btn-danger" : "btn-ghost"}`}
                          onClick={() => setStatus(order, value)}>{label}</button>
                ))}
                {canPay && !["paid", "cancelled"].includes(order.status) && (
                  <button className="btn btn-gold btn-sm" onClick={() => { setPaying(order); setMethod("cash"); }}>Collect payment</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showNew && (
        <Modal title="New order" onClose={() => setShowNew(false)} wide>
          <form className="form" onSubmit={placeOrder}>
            <Field label="Table / room number">
              <input required value={tableNo} onChange={(e) => setTableNo(e.target.value)} placeholder="e.g. T4 or Room 201" />
            </Field>
            <div className="menu-pick">
              {menu.filter((m) => m.is_available).map((m) => (
                <div className="pick-row" key={m.id}>
                  <div>
                    <strong>{m.name}</strong>
                    <p className="muted small">{money(m.price)}</p>
                  </div>
                  <div className="stepper">
                    <button type="button" className="icon-btn" onClick={() => setCart({ ...cart, [m.id]: Math.max(0, (cart[m.id] || 0) - 1) })}>−</button>
                    <span className="mono">{cart[m.id] || 0}</span>
                    <button type="button" className="icon-btn" onClick={() => setCart({ ...cart, [m.id]: (cart[m.id] || 0) + 1 })}>+</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="summary-bar">
              <span>{cartItems.length} item(s) selected</span>
              <strong>{money(cartTotal)}</strong>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowNew(false)}>Cancel</button>
              <button className="btn btn-gold" disabled={cartItems.length === 0}>Send to kitchen</button>
            </div>
          </form>
        </Modal>
      )}

      {paying && (
        <Modal title={`Collect ${money(paying.total)}`} onClose={() => setPaying(null)}>
          <div className="form">
            <Field label="Payment method">
              <select value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="cash">Cash</option><option value="card">Card</option><option value="upi">UPI</option>
              </select>
            </Field>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setPaying(null)}>Cancel</button>
              <button className="btn btn-gold" onClick={collect}>Confirm payment</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
