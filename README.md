# Lux Hotel Management System

Full-stack hotel management: **React** (HTML/CSS/JS, Vite) frontend + **Django REST API** backend + **MySQL** database.

## Features
- Login page with **Create account** (validates username, full name, Indian mobile number, strong password and confirm password, live password checklist)
- Login with username OR 10-digit mobile number
- **Rooms & Bookings**: 15 rooms (5 Standard, 4 Deluxe, 3 Family, 3 Suite), availability search by dates, manager books & cancels, double-booking prevention, automatic bill calculation
- **Menu**: add items with photo upload, mark unavailable / available, delete
- **Inventory**: stock levels, +/- adjustments, low-stock alerts and filter
- **Orders**: waiter creates orders, chef cooks, waiter serves, cashier collects payment (cash/card/UPI)
- **Dashboard** (manager): total orders, total revenue (food + rooms), today's revenue, 7-day revenue chart, occupancy
- **Staff**: manager creates waiter / cashier / chef / caretaker accounts, activates/disables/deletes them
- **Leave**: any staff member applies; manager approves or rejects
- Role-based sidebar and access control
- Real hotel photos on the login page (rotating slideshow) and the sidebar

## Roles
| Role | Access |
|---|---|
| Manager | Everything |
| Waiter | Menu (view), Orders (create, serve), Leave |
| Cashier | Rooms (view), Menu, Orders (collect payment), Leave |
| Chef | Menu (add/unavailable/delete), Orders (cook), Inventory, Leave |
| Caretaker | Rooms (maintenance status), Inventory, Leave |

Demo manager login: **username `manager` / password `Manager@123`**

---

## 1. MySQL database

Create the database (run in MySQL shell or MySQL Workbench):

```sql
CREATE DATABASE lux_hotel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## 2. Backend (Django API)

Requires **Python 3.10+**.

```bash
cd backend
python -m venv venv
# Windows:  venv\Scripts\activate
# macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
```

Set your MySQL credentials (defaults: host 127.0.0.1, port 3306, user root, empty password, database lux_hotel).

- Windows PowerShell: `$env:MYSQL_USER="root"; $env:MYSQL_PASSWORD="yourpassword"`
- macOS/Linux: `export MYSQL_USER=root MYSQL_PASSWORD=yourpassword`

Then:

```bash
python manage.py makemigrations accounts rooms menu inventory orders staff
python manage.py migrate
python manage.py seed_data          # creates manager + 15 rooms + menu + inventory
python manage.py runserver
```

API runs at **http://127.0.0.1:8000/api/**. Django admin: http://127.0.0.1:8000/admin/

## 3. Frontend (React)

Requires **Node.js 18+**.

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**

To point the frontend at another API URL, create `frontend/.env`:
```
VITE_API_URL=http://127.0.0.1:8000/api
```

---

## Deploying to Vercel

Deploy the frontend and API as **two Vercel projects** from this repository:

1. Import the repository for the frontend and set **Root Directory** to `frontend`. Vercel builds the Vite app; `frontend/vercel.json` enables client-side routes.
2. Import the repository again for the API and set **Root Directory** to `backend`. Vercel detects Django from `manage.py` and installs `backend/requirements.txt`.
3. Configure the API project's environment variables:
   - `DJANGO_SECRET_KEY`: a unique, randomly generated secret.
   - `DJANGO_DEBUG=0`
   - `DJANGO_ALLOWED_HOSTS`: comma-separated API hostnames, such as `.vercel.app,api.example.com`.
   - `CORS_ALLOWED_ORIGINS`: the frontend origin, such as `https://your-frontend.vercel.app` (comma-separated for additional origins).
   - `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_HOST`, and `MYSQL_PORT`: credentials for a publicly reachable managed MySQL database. The local MySQL defaults are not suitable for deployment.
4. Set `VITE_API_URL` in the frontend project's environment variables to the API's full URL ending in `/api` (for example, `https://your-api.vercel.app/api`), then redeploy the frontend.
5. Apply migrations against the production database from a trusted machine with the API's database environment variables configured: `python manage.py migrate` from `backend/`.

The database must be hosted separately; Vercel's function filesystem is ephemeral. Uploaded menu images therefore need external object storage for persistence—local `MEDIA_ROOT` uploads are not durable or served as production media. The seeded manager account uses the public demo password `Manager@123`; change it immediately after seeding and before exposing the deployment. Do not commit environment files or secrets.

---

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register/ | Create staff account (validated) |
| POST | /api/auth/login/ | Login (username or mobile) |
| GET | /api/auth/me/ | Current user |
| GET/POST/PATCH | /api/rooms/ | Rooms |
| GET | /api/rooms/availability/?check_in=&check_out= | Free rooms for dates |
| GET/POST/PATCH | /api/rooms/bookings/ | Bookings |
| POST | /api/rooms/bookings/{id}/cancel/ | Cancel booking |
| GET/POST/PATCH/DELETE | /api/menu/ | Menu items (multipart for photo) |
| POST | /api/menu/{id}/toggle/ | Available / unavailable |
| GET/POST/PATCH/DELETE | /api/inventory/ | Stock items |
| POST | /api/inventory/{id}/adjust/ | Add/remove stock `{"change": -2}` |
| GET | /api/inventory/low-stock/ | Low-stock items |
| GET/POST | /api/orders/ | Orders |
| POST | /api/orders/{id}/status/ | Kitchen/serve status |
| POST | /api/orders/{id}/pay/ | Collect payment |
| GET | /api/orders/summary/ | Manager dashboard totals |
| GET/POST/PATCH/DELETE | /api/staff/users/ | Staff accounts (manager) |
| GET/POST | /api/staff/leave/ | Leave requests |
| POST | /api/staff/leave/{id}/approve/ or /reject/ | Review leave (manager) |

## Notes
- Room and menu photos are hosted on Unsplash. Replace any URL in `backend/accounts/management/commands/seed_data.py` or edit records in the app.
- Uploaded menu photos are stored in `backend/media/menu/`.
- Change `DJANGO_SECRET_KEY` and set `DJANGO_DEBUG=0` before deploying.
