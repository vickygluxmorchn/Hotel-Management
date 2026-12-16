import { useEffect, useState } from "react";
import { api, errorMessage } from "../api";
import { Notice, PageHeader, Stat } from "../components/ui";
import { money } from "../lib/constants";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api.get("/orders/summary/")
      .then((r) => setData(r.data))
      .catch((e) => setMsg({ type: "error", text: errorMessage(e) }));
  }, []);

  const max = data ? Math.max(1, ...data.daily_revenue.map((d) => d.revenue)) : 1;

  return (
    <div className="page">
      <PageHeader title="Good day, Manager" subtitle="A live view of hotel revenue, occupancy and operations." />
      <Notice msg={msg} onClose={() => setMsg(null)} />
      {data && (
        <>
          <div className="stat-grid">
            <Stat label="Total revenue" value={money(data.total_revenue)} hint={`Food ${money(data.food_revenue)} · Rooms ${money(data.room_revenue)}`} />
            <Stat label="Today's revenue" value={money(data.today_revenue)} hint="Paid orders today" />
            <Stat label="Total orders" value={data.total_orders} hint={`${data.open_orders} open · ${data.paid_orders} paid`} />
            <Stat label="Room occupancy" value={`${data.rooms_occupied}/${data.rooms_total}`} hint="Rooms occupied tonight" />
            <Stat label="Low stock items" value={data.low_stock_count} hint="Need restocking" />
            <Stat label="Pending leave" value={data.pending_leaves} hint="Awaiting your approval" />
          </div>

          <div className="card chart-card">
            <div className="card-head">
              <div>
                <h3>Revenue · last 7 days</h3>
                <p className="muted">Paid food orders</p>
              </div>
            </div>
            <div className="bars">
              {data.daily_revenue.map((d) => (
                <div className="bar-col" key={d.date}>
                  <span className="bar-value">{money(d.revenue)}</span>
                  <div className="bar" style={{ height: `${Math.max(4, (d.revenue / max) * 100)}%` }} />
                  <span className="bar-label">{d.date}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
