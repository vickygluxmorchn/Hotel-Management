import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Rooms from "./pages/Rooms";
import Menu from "./pages/Menu";
import Inventory from "./pages/Inventory";
import Orders from "./pages/Orders";
import Staff from "./pages/Staff";
import Leave from "./pages/Leave";

function Protected({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/leave" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Protected><Layout /></Protected>}>
          <Route index element={<Protected roles={["manager"]}><Dashboard /></Protected>} />
          <Route path="rooms" element={<Protected roles={["manager", "cashier", "caretaker"]}><Rooms /></Protected>} />
          <Route path="menu" element={<Protected roles={["manager", "waiter", "chef", "cashier"]}><Menu /></Protected>} />
          <Route path="orders" element={<Protected roles={["manager", "waiter", "chef", "cashier"]}><Orders /></Protected>} />
          <Route path="inventory" element={<Protected roles={["manager", "chef", "caretaker"]}><Inventory /></Protected>} />
          <Route path="staff" element={<Protected roles={["manager"]}><Staff /></Protected>} />
          <Route path="leave" element={<Leave />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
