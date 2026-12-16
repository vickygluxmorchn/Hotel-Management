import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Circle, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../auth";
import { errorMessage } from "../api";
import { HOTEL_PHOTOS, ROLE_LABEL } from "../lib/constants";
import {
  validateConfirm, validateFullName, validateMobile, validatePassword,
  validateUsername, passwordRules,
} from "../lib/validators";
import { Field } from "../components/ui";

const EMPTY_SIGNUP = {
  full_name: "", username: "", mobile: "", role: "waiter", password: "", confirm_password: "",
};

export default function Login() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("signin");
  const [slide, setSlide] = useState(0);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [touched, setTouched] = useState({});
  const [signin, setSignin] = useState({ username: "", password: "" });
  const [signup, setSignup] = useState(EMPTY_SIGNUP);

  useEffect(() => {
    const timer = setInterval(() => setSlide((s) => (s + 1) % HOTEL_PHOTOS.length), 5000);
    return () => clearInterval(timer);
  }, []);

  const errors = {
    full_name: validateFullName(signup.full_name),
    username: validateUsername(signup.username),
    mobile: validateMobile(signup.mobile),
    password: validatePassword(signup.password),
    confirm_password: validateConfirm(signup.password, signup.confirm_password),
  };
  const signupValid = Object.values(errors).every((e) => !e);
  const showErr = (field) => touched[field] && errors[field];

  const handleSignin = async (e) => {
    e.preventDefault();
    setServerError("");
    if (!signin.username || !signin.password) return setServerError("Enter your username or mobile and password.");
    setLoading(true);
    try {
      await login(signin.username.trim(), signin.password);
      navigate("/");
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setServerError("");
    setTouched(Object.fromEntries(Object.keys(errors).map((k) => [k, true])));
    if (!signupValid) return;
    setLoading(true);
    try {
      await register({ ...signup, mobile: signup.mobile.replace(/[\s-]/g, "").slice(-10) });
      navigate("/");
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-hero">
        {HOTEL_PHOTOS.map((p, i) => (
          <div key={p.url} className={`hero-slide ${i === slide ? "active" : ""}`}
               style={{ backgroundImage: `url(${p.url})` }} />
        ))}
        <div className="hero-content">
          <p className="eyebrow">Welcome to</p>
          <h1 className="hero-title">Lux Hotel</h1>
          <p className="hero-text">
            Rooms, dining, inventory and staff, unified in one refined workspace.
          </p>
          <div className="hero-dots">
            {HOTEL_PHOTOS.map((p, i) => (
              <button key={p.url} className={i === slide ? "dot active" : "dot"} onClick={() => setSlide(i)}
                      aria-label={`Show ${p.caption}`} />
            ))}
          </div>
          <p className="hero-caption">{HOTEL_PHOTOS[slide].caption}</p>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="tabs">
            <button className={mode === "signin" ? "tab active" : "tab"} onClick={() => { setMode("signin"); setServerError(""); }}>
              Sign in
            </button>
            <button className={mode === "signup" ? "tab active" : "tab"} onClick={() => { setMode("signup"); setServerError(""); }}>
              Create account
            </button>
          </div>

          {mode === "signin" ? (
            <form onSubmit={handleSignin} className="form">
              <h2>Welcome back</h2>
              <p className="muted">Sign in with your username or registered mobile number.</p>
              <Field label="Username or mobile">
                <input value={signin.username} placeholder="e.g. manager or 9000000001"
                       onChange={(e) => setSignin({ ...signin, username: e.target.value })} autoComplete="username" />
              </Field>
              <Field label="Password">
                <div className="input-wrap">
                  <input type={showPwd ? "text" : "password"} value={signin.password} autoComplete="current-password"
                         onChange={(e) => setSignin({ ...signin, password: e.target.value })} />
                  <button type="button" className="eye" onClick={() => setShowPwd(!showPwd)}>
                    {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </Field>
              {serverError && <div className="notice notice-error">{serverError}</div>}
              <button className="btn btn-gold btn-block" disabled={loading}>
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="form">
              <h2>Create your account</h2>
              <p className="muted">For waiters, cashiers, chefs and caretakers. Manager accounts are issued by Lux Hotel.</p>
              <div className="grid-2">
                <Field label="Full name" error={showErr("full_name")}>
                  <input value={signup.full_name} onBlur={() => setTouched({ ...touched, full_name: true })}
                         onChange={(e) => setSignup({ ...signup, full_name: e.target.value })} />
                </Field>
                <Field label="Username" error={showErr("username")}>
                  <input value={signup.username} onBlur={() => setTouched({ ...touched, username: true })}
                         onChange={(e) => setSignup({ ...signup, username: e.target.value })} />
                </Field>
              </div>
              <div className="grid-2">
                <Field label="Mobile number" error={showErr("mobile")}>
                  <input value={signup.mobile} placeholder="10-digit mobile" inputMode="tel"
                         onBlur={() => setTouched({ ...touched, mobile: true })}
                         onChange={(e) => setSignup({ ...signup, mobile: e.target.value })} />
                </Field>
                <Field label="Role">
                  <select value={signup.role} onChange={(e) => setSignup({ ...signup, role: e.target.value })}>
                    {["waiter", "cashier", "chef", "caretaker"].map((r) => (
                      <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label="Password" error={showErr("password")}>
                <div className="input-wrap">
                  <input type={showPwd ? "text" : "password"} value={signup.password}
                         onBlur={() => setTouched({ ...touched, password: true })}
                         onChange={(e) => setSignup({ ...signup, password: e.target.value })} />
                  <button type="button" className="eye" onClick={() => setShowPwd(!showPwd)}>
                    {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </Field>
              <ul className="rules">
                {passwordRules(signup.password).map((r) => (
                  <li key={r.label} className={r.ok ? "ok" : ""}>
                    {r.ok ? <CheckCircle2 size={14} /> : <Circle size={14} />} {r.label}
                  </li>
                ))}
              </ul>
              <Field label="Confirm password" error={showErr("confirm_password")}>
                <input type="password" value={signup.confirm_password}
                       onBlur={() => setTouched({ ...touched, confirm_password: true })}
                       onChange={(e) => setSignup({ ...signup, confirm_password: e.target.value })} />
              </Field>
              {serverError && <div className="notice notice-error">{serverError}</div>}
              <button className="btn btn-gold btn-block" disabled={loading}>
                {loading ? "Creating account..." : "Create account"}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
