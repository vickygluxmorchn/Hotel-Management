export const FALLBACK_IMG = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=900";

export const HOTEL_PHOTOS = [
  { url: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1400", caption: "The Grand Lobby" },
  { url: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1400", caption: "Deluxe Suites" },
  { url: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=1400", caption: "Infinity Pool" },
  { url: "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=1400", caption: "Signature Dining" },
];

export const ROLE_LABEL = {
  manager: "Manager",
  waiter: "Waiter",
  cashier: "Cashier",
  chef: "Chef",
  caretaker: "Caretaker",
};

export const money = (n) =>
  "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
