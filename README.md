# CareLane – Clinic Appointment Booking (Laravel + React)

A full-stack demo of an online appointment booking system for a fictional medical centre. Patients browse doctors, pick a free time slot and get a booking reference. Front-desk staff sign in to a dashboard to run the day.

All doctors, patients and bookings are sample data.

## Features

**Patients**
- Modern responsive UI with light and dark themes
- Browse doctors by specialty, with fees, qualifications, languages and weekly hours
- Pick a day and see live free and taken slots, generated from each doctor's weekly schedule
- Book with name, phone and email, then get a booking reference (e.g. `CL-7QSQV2`)
- Look up or cancel a booking with its reference and email

**Staff dashboard**
- Token login (Laravel Sanctum)
- Day view with KPIs: appointments, checked in, completed, booked for the next 7 days
- Appointment list with search (patient, phone, reference), doctor and status filters
- Update status: booked, checked in, completed, cancelled, no-show
- Patients-per-doctor load chart

**Back-end rules**
- Slots are built from weekly schedules (start, end, slot length); past times and taken slots are unavailable
- Double booking is blocked inside a DB transaction with a row lock
- Bookings are limited to 30 days ahead; rate limiting on public write endpoints
- Feature tests cover slots, booking, double booking, cancellation and auth

## Structure

```
backend/    Laravel files: models, migration, controllers, form request, slot service, routes, seeder, tests
frontend/   React + Vite app (src/api/index.js talks to Laravel, src/api/mock.js is the built-in demo API)
```

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/specialties | Specialties with doctor counts |
| GET | /api/doctors?specialty=&q= | Doctors with specialty and schedules |
| GET | /api/doctors/{id} | Doctor profile |
| GET | /api/doctors/{id}/slots?date=YYYY-MM-DD | Slots for a day, marked available or not |
| POST | /api/appointments | Book a slot |
| GET | /api/appointments/{ref}?email= | Look up a booking |
| POST | /api/appointments/{ref}/cancel | Cancel a booking |
| POST | /api/admin/login | Staff login, returns a token |
| GET | /api/admin/dashboard?date= | Day summary (auth) |
| GET | /api/admin/appointments?date=&doctor_id=&status=&q= | Appointment list (auth) |
| PATCH | /api/admin/appointments/{id} | Change status (auth) |

## Run it

### 1. Back end (Laravel 11 or newer, PHP 8.2+)

```bash
composer create-project laravel/laravel carelane-api
cd carelane-api
php artisan install:api          # adds Sanctum and routes/api.php
```

Copy everything inside `backend/` into `carelane-api/`, overwriting `routes/api.php` and `app/Models/User.php`. Then:

```bash
php artisan migrate:fresh --seed  # SQLite by default; set DB_* in .env for MySQL
php artisan test                  # runs tests/Feature/BookingTest.php
php artisan serve                 # http://localhost:8000
```

Staff login: `admin@carelane.test` / `password` (demo only).

### 2. Front end

```bash
cd frontend
npm install
cp .env.example .env              # VITE_API_URL=http://localhost:8000/api
npm run dev                       # http://localhost:5173
```

Without `VITE_API_URL` the app runs on the built-in demo API, which follows the same rules as the Laravel back end. That's how the live demo is hosted.

## Tech
Laravel, Eloquent, Sanctum, form requests, service class, feature tests · React 18, Vite, plain CSS (light/dark themes), hash routing · MySQL or SQLite
