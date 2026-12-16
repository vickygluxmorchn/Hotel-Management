export const validateUsername = (v) =>
  /^[A-Za-z0-9_.]{4,30}$/.test(v) ? "" : "Username must be 4-30 characters: letters, numbers, _ or .";

export const validateFullName = (v) =>
  v.trim().length >= 3 ? "" : "Please enter your full name (at least 3 characters).";

export const validateMobile = (v) => {
  const cleaned = v.replace(/[\s-]/g, "");
  return /^(\+91)?[6-9]\d{9}$/.test(cleaned)
    ? ""
    : "Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9.";
};

export const passwordRules = (v) => [
  { label: "At least 8 characters", ok: v.length >= 8 },
  { label: "One uppercase letter", ok: /[A-Z]/.test(v) },
  { label: "One lowercase letter", ok: /[a-z]/.test(v) },
  { label: "One number", ok: /\d/.test(v) },
  { label: "One special character", ok: /[^A-Za-z0-9]/.test(v) },
];

export const validatePassword = (v) => {
  const missing = passwordRules(v).filter((r) => !r.ok).map((r) => r.label.toLowerCase());
  return missing.length ? `Password needs: ${missing.join(", ")}.` : "";
};

export const validateConfirm = (password, confirm) =>
  password === confirm ? "" : "Passwords do not match.";
