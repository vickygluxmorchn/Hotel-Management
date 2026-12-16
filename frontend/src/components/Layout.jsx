import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BedDouble, CalendarDays, Boxes, ClipboardList, LayoutDashboard,
  LogOut, Menu as MenuIcon, UtensilsCrossed, Users,
} from "lucide-react";
import { useAuth } from "../auth";
import { HOTEL_PHOTOS, ROLE_LABEL } from "../lib/constants";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, roles: ["manager"] },
  { to: "/rooms", label: "Rooms & Bookings", icon: BedDouble, roles: ["manager", "cashier", "caretaker"] },
  { to: "/menu", label: "Menu", icon: UtensilsCrossed, roles: ["manager", "waiter", "chef", "cashier"] },
  { to: "/orders", label: "Orders", icon: ClipboardList, roles: ["manager", "waiter", "chef", "cashier"] },
  { to: "/inventory", label: "Inventory", icon: Boxes, roles: ["manager", "chef", "caretaker"] },
  { to: "/staff", label: "Staff", icon: Users, roles: ["manager"] },
  { to: "/leave", label: "Leave", icon: CalendarDays, roles: ["manager", "waiter", "cashier", "chef", "caretaker"] },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setPhotoIndex((i) => (i + 1) % HOTEL_PHOTOS.length), 6000);
    return () => clearInterval(timer);
  }, []);

  const photo = HOTEL_PHOTOS[photoIndex];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <button className="mobile-toggle" onClick={() => setOpen(!open)} aria-label="Toggle menu">
        <MenuIcon size={20} />
      </button>

      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-hero" style={{ backgroundImage: `url(${photo.url})` }}>
          <div className="sidebar-hero-overlay">
            <p className="eyebrow">Est. 1998 · Chennai</p>
            <h2 className="brand">Lux Hotel</h2>
            <p className="brand-sub">{photo.caption}</p>
          </div>
        </div>

        <nav className="nav">
          {NAV.filter((item) => item.roles.includes(user.role)).map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="user-chip">
            <div className="avatar">{(user.full_name || user.username).charAt(0).toUpperCase()}</div>
            <div>
              <p className="user-name">{user.full_name || user.username}</p>
              <p className="user-role">{ROLE_LABEL[user.role]}</p>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
