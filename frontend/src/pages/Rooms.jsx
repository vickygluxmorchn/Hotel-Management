import { useEffect, useMemo, useState } from "react";
import { api, errorMessage } from "../api";
import { useAuth } from "../auth";
import { Badge, Empty, Field, Modal, Notice, PageHeader, STATUS_TONE } from "../components/ui";
import { FALLBACK_IMG, money } from "../lib/constants";

const TYPES = [
  { value: "all", label: "All rooms" },
  { value: "standard", label: "Standard" },
  { value: "deluxe", label: "Deluxe" },
  { value: "family", label: "Family" },
  { value: "suite", label: "Suite" },
];
const EMPTY_BOOKING = {
  room: "", guest_name: "", guest_mobile: "", guest_email: "",
  check_in: "", check_out: "", adults: 1, children: 0,
};

export default function Rooms() {
  const { user } = useAuth();
  const isManager = user.role === "manager";
  const canMaintain = ["manager", "caretaker"].includes(user.role);
  const [tab, setTab] = useState("rooms");
  const [typeFilter, setTypeFilter] = useState("all");
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [form, setForm] = useState(EMPTY_BOOKING);
  const [availableIds, setAvailableIds] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = async () => {
    try {
      const [r, b] = await Promise.all([api.get("/rooms/"), api.get("/rooms/bookings/")]);
      setRooms(r.data);
      setBookings(b.data);
    } catch (e) {
      setMsg({ type: "error", text: errorMessage(e) });
    }
  };
  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (form.check_in && form.check_out && form.check_out > form.check_in) {
      api.get("/rooms/availability/", { params: { check_in: form.check_in, check_out: form.check_out } })
        .then((r) => setAvailableIds(r.data.map((x) => x.id)))
        .catch(() => setAvailableIds(null));
    } else {
      setAvailableIds(null);
    }
  }, [form.check_in, form.check_out]);

  const bookableRooms = rooms.filter((r) => r.status === "available" && (availableIds === null || availableIds.includes(r.id)));
  const selectedRoom = rooms.find((r) => String(r.id) === String(form.room));
  const nights = form.check_in && form.check_out && form.check_out > form.check_in
    ? Math.round((new Date(form.check_out) - new Date(form.check_in)) / 86400000) : 0;
  const visibleRooms = useMemo(
    () => rooms.filter((r) => typeFilter === "all" || r.room_type === typeFilter),
    [rooms, typeFilter]
  );

  const submitBooking = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await api.post("/rooms/bookings/", { ...form, room: Number(form.room), guest_mobile: form.guest_mobile.replace(/\D/g, "").slice(-10) });
      setShowNew(false);
      setForm(EMPTY_BOOKING);
      setMsg({ type: "success", text: "Booking confirmed successfully." });
      load();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const cancelBooking = async (id) => {
    if (!window.confirm("Cancel this booking?")) return;
    try {
      await api.post(`/rooms/bookings/${id}/cancel/`);
      setMsg({ type: "success", text: "Booking cancelled." });
      load();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    }
  };

  const toggleMaintenance = async (room) => {
    const status = room.status === "available" ? "maintenance" : "available";
    try {
      await api.patch(`/rooms/${room.id}/`, { status });
      load();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Rooms & Bookings"
        subtitle="15 rooms across four categories. Manage occupancy in real time."
        actions={isManager && <button className="btn btn-gold" onClick={() => setShowNew(true)}>+ New booking</button>}
      />
      <Notice msg={msg} onClose={() => setMsg(null)} />

      <div className="segmented">
        <button className={tab === "rooms" ? "active" : ""} onClick={() => setTab("rooms")}>Rooms</button>
        <button className={tab === "bookings" ? "active" : ""} onClick={() => setTab("bookings")}>Bookings</button>
      </div>

      {tab === "rooms" && (
        <>
          <div className="chips">
            {TYPES.map((t) => (
              <button key={t.value} className={`chip ${typeFilter === t.value ? "active" : ""}`}
                      onClick={() => setTypeFilter(t.value)}>{t.label}</button>
            ))}
          </div>
          <div className="room-grid">
            {visibleRooms.map((room) => (
              <div className="card room-card" key={room.id}>
                <div className="room-img">
                  <img src={room.image || FALLBACK_IMG} alt={room.type_label}
                       onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }} />
                  <Badge tone={STATUS_TONE[room.status]}>{room.status_label}</Badge>
                </div>
                <div className="room-body">
                  <div className="row-between">
                    <h3>Room {room.number}</h3>
                    <span className="muted small">Floor {room.floor}</span>
                  </div>
                  <p className="muted">{room.type_label} · up to {room.capacity} guests</p>
                  <div className="row-between">
                    <strong className="price">{money(room.price_per_night)}<span> / night</span></strong>
                    {canMaintain && (
                      <button className="btn btn-ghost btn-sm" onClick={() => toggleMaintenance(room)}>
                        {room.status === "available" ? "Set maintenance" : "Reopen room"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === "bookings" && (
        <div className="card table-card">
          {bookings.length === 0 ? <Empty text="No bookings yet." /> : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Guest</th><th>Room</th><th>Stay</th><th>Guests</th><th>Amount</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td><strong>{b.guest_name}</strong><div className="muted small">{b.guest_mobile}</div></td>
                      <td>{b.room_number} <span className="muted small">{b.room_type}</span></td>
                      <td>{b.check_in} → {b.check_out}</td>
                      <td>{b.adults}A {b.children ? `+ ${b.children}C` : ""}</td>
                      <td>{money(b.total_amount)}</td>
                      <td><Badge tone={STATUS_TONE[b.status]}>{b.status.replace("_", " ")}</Badge></td>
                      <td className="right">
                        {isManager && ["confirmed", "checked_in"].includes(b.status) && (
                          <button className="btn btn-danger btn-sm" onClick={() => cancelBooking(b.id)}>Cancel</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {showNew && (
        <Modal title="New room booking" onClose={() => setShowNew(false)} wide>
          <form className="form" onSubmit={submitBooking}>
            <div className="grid-2">
              <Field label="Check-in">
                <input type="date" required value={form.check_in} onChange={(e) => setForm({ ...form, check_in: e.target.value, room: "" })} />
              </Field>
              <Field label="Check-out">
                <input type="date" required value={form.check_out} onChange={(e) => setForm({ ...form, check_out: e.target.value, room: "" })} />
              </Field>
            </div>
            <Field label={availableIds === null ? "Room (select dates to see availability)" : `Room · ${bookableRooms.length} available`}>
              <select required value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })}>
                <option value="">Choose a room</option>
                {bookableRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Room {r.number} · {r.type_label} · {money(r.price_per_night)}/night
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid-2">
              <Field label="Guest name">
                <input required value={form.guest_name} onChange={(e) => setForm({ ...form, guest_name: e.target.value })} />
              </Field>
              <Field label="Guest mobile">
                <input required inputMode="tel" placeholder="10-digit mobile" value={form.guest_mobile}
                       onChange={(e) => setForm({ ...form, guest_mobile: e.target.value })} />
              </Field>
            </div>
            <div className="grid-3">
              <Field label="Email (optional)">
                <input type="email" value={form.guest_email} onChange={(e) => setForm({ ...form, guest_email: e.target.value })} />
              </Field>
              <Field label="Adults">
                <input type="number" min="1" max="10" value={form.adults} onChange={(e) => setForm({ ...form, adults: e.target.value })} />
              </Field>
              <Field label="Children">
                <input type="number" min="0" max="10" value={form.children} onChange={(e) => setForm({ ...form, children: e.target.value })} />
              </Field>
            </div>
            {selectedRoom && nights > 0 && (
              <div className="summary-bar">
                <span>{nights} night{nights > 1 ? "s" : ""} × {money(selectedRoom.price_per_night)}</span>
                <strong>{money(nights * selectedRoom.price_per_night)}</strong>
              </div>
            )}
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setShowNew(false)}>Cancel</button>
              <button className="btn btn-gold" disabled={saving}>{saving ? "Booking..." : "Confirm booking"}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
