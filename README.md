# TurfUp

A complete MERN turf discovery and booking platform.

## Features

- Turf listings with addresses, sports, pricing, opening hours and map coordinates
- Server-side address geocoding through OpenStreetMap/Nominatim
- Hourly slot availability with MongoDB unique booking protection
- Open-Meteo weather probabilities by court location and date
- Mock payment confirmation and 5-minute held-slot state
- Cancellation refunds: 100% 24+ hours before, 50% after 24 hours, and 100% for 60%+ rain risk
- JWT registration/login and role-based turf ownership
- Responsive React interface for discovery and booking

## Run locally

1. Install MongoDB Community Server and start it locally.
2. Copy `.env.example` to `server/.env` and set `JWT_SECRET`.
3. Install dependencies:

```powershell
npm --prefix client install
npm --prefix server install
```

4. Seed demo data:

```powershell
npm run seed
```

5. Start both applications in separate terminals:

```powershell
npm run dev:server
npm run dev:client
```

Open `http://localhost:5173`. Owner demo login: `owner@turfup.com` / `Password123!`.

## API

- `POST /api/auth/register`, `POST /api/auth/login`
- `GET /api/turfs`, `POST /api/turfs`
- `GET /api/turfs/:id/slots?date=YYYY-MM-DD`
- `GET /api/turfs/:id/weather?date=YYYY-MM-DD`
- `GET /api/geocode?q=address`
- `POST /api/bookings`, `GET /api/bookings/me`
- `POST /api/bookings/:id/cancel`
