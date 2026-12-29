# Automation of Travel Agency (ATA) — XYZ Travels Ltd.

A complete, full-stack web application built from scratch following **FS_ATA.pdf (v2.20)**, **DD_ATA.pdf (v2.2.1)**, and **RS_ATA.pdf (v2.20)** specifications.

## Technology Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS v4, React Router v7, Axios, Lucide React, Recharts, React Hook Form + Zod, jsPDF + jsPDF-AutoTable, React Hot Toast
- **Backend:** Node.js, Express.js, Mongoose, JWT, bcryptjs, Zod, Helmet, CORS, Morgan, Express Rate Limit
- **Database:** MongoDB 8.2 (persistent WiredTiger storage)

## Project Structure

```text
Automation-of-Travel-Agency/
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/ui/      # Badge, Button, Modal, ConfirmDialog, StatCard, Logo, Feedback
│       ├── context/            # AuthContext (JWT + role session)
│       ├── layouts/            # PublicLayout, DashboardLayout
│       ├── pages/
│       │   ├── admin/          # Dashboard, Vehicles, Drivers, Routes, Reservations, Customers, Reports & Settings
│       │   └── customer/       # Dashboard, SearchVehicles, BookVehicle, Payment, MyBookings, BookingDetail, Profile
│       ├── services/           # Axios API client with interceptors
│       ├── utils/              # Formatters, CSV export, PDF e-ticket & revenue report generators
│       └── App.jsx
├── backend/
│   ├── config/                 # MongoDB connection
│   ├── controllers/            # Auth, Vehicle, Route, Driver, Booking, Payment, Admin
│   ├── middleware/             # JWT auth & RBAC, Zod validation, error handler
│   ├── models/                 # Counter, UserCredentials, UserProfile, Vehicle, Driver, Route, CreditCard, Reservation, PaymentTransaction, Settings
│   ├── routes/                 # Express REST API routes
│   ├── scripts/                # start-mongo.ps1 helper
│   ├── utils/                  # idGenerator, dateUtils, validationSchemas, seed.js
│   ├── server.js
│   └── .env
├── .gitignore
└── README.md
```

## Exact Commands to Run on Windows 11 (PowerShell)

### 1. Start MongoDB (Terminal 1)

If MongoDB Community Server is not installed as a Windows service, run the included helper script (uses `mongod` in PATH or the cached MongoDB 8.2.6 binary with persistent storage in `backend/.mongodb-data`):

```powershell
cd "$env:USERPROFILE\OneDrive\Desktop\Automation-of-Travel-Agency\backend"
powershell -ExecutionPolicy Bypass -File .\scripts\start-mongo.ps1
```

*(Optional: To install MongoDB Community Server system-wide, run `winget install MongoDB.Server` in an Administrator terminal.)*

### 2. Seed Database (One-time / Idempotent)

```powershell
cd "$env:USERPROFILE\OneDrive\Desktop\Automation-of-Travel-Agency\backend"
npm run seed
```

### 3. Start Backend API Server (Terminal 2)

```powershell
cd "$env:USERPROFILE\OneDrive\Desktop\Automation-of-Travel-Agency\backend"
npm run dev
```

API runs at: `http://localhost:5000` (Health check: `http://localhost:5000/api/health`)

### 4. Start Frontend Dev Server (Terminal 3)

```powershell
cd "$env:USERPROFILE\OneDrive\Desktop\Automation-of-Travel-Agency\frontend"
npm run dev
```

Web app runs at: `http://localhost:5173`

## Default Seeded Credentials

| Role | User ID | Email | Password |
| :--- | :--- | :--- | :--- |
| Administrator | `AD1000` | `admin@xyztravels.com` | `Admin@123` |
| Customer | `PR1001` | `priya.sharma@gmail.com` | `Customer@123` |
| Customer | `AR1002` | `arjun.mehta@gmail.com` | `Customer@123` |
| Customer | `KA1003` | `kavya.nair@gmail.com` | `Customer@123` |

## Seeded Test Credit Cards (Simulated Payment Gateway)

| Card Holder | Card Number | Valid From – To | CVV | Balance / Purpose |
| :--- | :--- | :--- | :--- | :--- |
| Priya Sharma | `4532 0151 1283 0366` | `01/2024 – 12/2030` | `412` | ₹1,25,000 (Valid) |
| XYZ Demo Card | `4111 1111 1111 1111` | `01/2024 – 12/2030` | `123` | ₹2,00,000 (Valid) |
| Low Balance Test Card | `4222 2222 2222 2222` | `01/2024 – 12/2030` | `111` | ₹250 (Tests insufficient balance) |
| Expired Test Card | `4444 3333 2222 1111` | `01/2020 – 12/2024` | `999` | Expired (Tests expiry rejection) |

*(Plus 6 more seeded Visa/Mastercard/RuPay entries meeting the RS_ATA minimum of 10 cards.)*

## Implemented Business Rules

1. **Auto-generated DD_ATA IDs** via atomic MongoDB counters starting at `1000` (`UserID`, `VehicleID`, `DriverID`, `RouteID`, `ReservationID`, `TransactionID`).
2. **Fare Calculation:** `Total Fare = Route Distance × Vehicle Fare Per Kilometre` (computed authoritatively on the server).
3. **Configurable AC vs Non-AC Fares:** Admin can update default AC & Non-AC rates and optionally bulk-sync existing vehicles.
4. **Live Availability & Overlap Prevention:** Only unbooked `Available` vehicles appear in search. MongoDB partial unique indexes mathematically prevent double-booking a vehicle or double-assigning a driver on the same journey date.
5. **Payment-Gated Confirmation:** Reservations remain `Pending Payment` until credit card validation and deduction succeed.
6. **Cancellation & Release:** Customers cannot cancel once the journey date begins; eligible cancellations refund payment to the card and release both vehicle and driver.
7. **Capacity Guard:** Passenger count cannot exceed vehicle seating capacity.
8. **Admin-Only Driver Allotment:** Customers cannot choose drivers; Admin allots conflict-free available drivers.
9. **PDF E-Tickets & Reports:** Downloadable styled PDF e-tickets (`jsPDF`) and CSV/PDF revenue reports.
10. **Session Security:** JWT with bcrypt hashing, role-based access control (`A`/`C`), and server-side token invalidation on logout.
