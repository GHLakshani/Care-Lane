// In-browser stand-in for the Laravel API, used when VITE_API_URL is not set.
// It follows the same rules as backend/app/Services/SlotService.php and the controllers.
import { SPECIALTIES, DOCTORS, PATIENTS } from './data.js';

const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const toTime = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const WINDOW = 30;
const STATUSES = ['booked', 'checked_in', 'completed', 'cancelled', 'no_show'];
const ADMIN = { email: 'admin@carelane.test', password: 'password', name: 'Front Desk' };

const fail = (status, message, errors) => { const e = new Error(message); e.status = status; e.errors = errors; throw e; };
const wait = v => new Promise(r => setTimeout(() => r(structuredClone(v)), 180));

const specialtyOf = d => SPECIALTIES.find(s => s.id === d.specialty_id);
const doctorJson = d => {
  const { schedules, ...rest } = d;
  return { ...rest, specialty: specialtyOf(d), schedules: schedules.map(([weekday, start_time, end_time, slot_minutes]) => ({ weekday, start_time, end_time, slot_minutes })) };
};

let appointments = [];
let nextId = 1;
const ref = () => 'CL-' + Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const withDoctor = a => ({ ...a, doctor: doctorJson(DOCTORS.find(d => d.id === a.doctor_id)) });

function slotsFor(doctor, date) {
  const now = new Date();
  const day = parseYmd(date);
  const today = parseYmd(ymd(now));
  const max = new Date(today); max.setDate(max.getDate() + WINDOW);
  if (day < today || day > max) return [];
  const taken = appointments.filter(a => a.doctor_id === doctor.id && a.date === date && a.status !== 'cancelled').map(a => a.time);
  const nowMin = date === ymd(now) ? now.getHours() * 60 + now.getMinutes() : -1;
  const out = [];
  doctor.schedules.filter(s => s[0] === day.getDay()).sort((a, b) => toMin(a[1]) - toMin(b[1])).forEach(([, start, end, mins]) => {
    for (let m = toMin(start); m + mins <= toMin(end); m += mins) {
      const time = toTime(m);
      out.push({ time, available: !taken.includes(time) && m > nowMin });
    }
  });
  return out;
}

// Seed: a busy today (earlier patients already seen) and two bookings per doctor per day for the next week.
(function seed() {
  let i = 0;
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const add = (doctor, date, time, status) => {
    const name = PATIENTS[i++ % PATIENTS.length];
    appointments.push({ id: nextId++, reference: ref(), doctor_id: doctor.id, date, time, patient_name: name,
      phone: `+94 77 555 0${100 + i}`, email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`, reason: 'Consultation', status });
  };
  DOCTORS.forEach(doctor => {
    // Today: every other slot of the doctor's hours, past ones marked as seen.
    const today = ymd(now);
    doctor.schedules.filter(s => s[0] === now.getDay()).forEach(([, start, end, mins]) => {
      let k = 0;
      for (let m = toMin(start); m + mins <= toMin(end); m += mins, k++) {
        if (k % 2) continue;
        const past = m + mins <= nowMin;
        add(doctor, today, toTime(m), past ? (k % 6 === 4 ? 'no_show' : 'completed') : (m <= nowMin ? 'checked_in' : 'booked'));
      }
    });
    for (let d = 1; d <= 7; d++) {
      const day = new Date(now); day.setDate(now.getDate() + d);
      const date = ymd(day);
      slotsFor(doctor, date).filter(s => s.available).slice(0, 2).forEach(s => add(doctor, date, s.time, 'booked'));
    }
  });
  // The next two patients today are already waiting at reception.
  appointments.filter(a => a.date === ymd(now) && a.status === 'booked').sort((a, b) => a.time.localeCompare(b.time))
    .slice(0, 2).forEach(a => { a.status = 'checked_in'; });
})();

let token = null;
const requireAuth = t => { if (!t || t !== token) fail(401, 'Unauthenticated.'); };

export const mockApi = {
  specialties: () => wait(SPECIALTIES.map(s => ({ ...s, doctors_count: DOCTORS.filter(d => d.specialty_id === s.id).length }))),
  doctors: ({ specialty, q } = {}) => wait(DOCTORS
    .filter(d => !specialty || specialtyOf(d).slug === specialty)
    .filter(d => !q || d.name.toLowerCase().includes(q.toLowerCase()))
    .map(doctorJson)),
  doctor: id => { const d = DOCTORS.find(x => x.id === Number(id)); if (!d) fail(404, 'Not found'); return wait(doctorJson(d)); },
  slots: (id, date) => { const d = DOCTORS.find(x => x.id === Number(id)); if (!d) fail(404, 'Not found'); return wait({ date, slots: slotsFor(d, date) }); },

  book: data => {
    const errors = {};
    if (!data.patient_name?.trim()) errors.patient_name = ['Please enter your name.'];
    if (!/^[0-9+\s\-()]{7,30}$/.test(data.phone || '')) errors.phone = ['Please enter a valid phone number.'];
    if (!/^\S+@\S+\.\S+$/.test(data.email || '')) errors.email = ['Please enter a valid email.'];
    if (Object.keys(errors).length) fail(422, 'Please check the form.', errors);
    const doctor = DOCTORS.find(d => d.id === Number(data.doctor_id));
    const slot = doctor && slotsFor(doctor, data.date).find(s => s.time === data.time);
    if (!slot || !slot.available) fail(422, 'That time is no longer available. Please pick another slot.', { time: ['That time is no longer available.'] });
    const a = { id: nextId++, reference: ref(), status: 'booked', reason: data.reason || null, ...data, doctor_id: doctor.id };
    appointments.push(a);
    return wait(withDoctor(a));
  },
  lookup: (reference, email) => {
    const a = appointments.find(x => x.reference === reference.trim().toUpperCase() && x.email.toLowerCase() === email.trim().toLowerCase());
    if (!a) fail(404, 'No booking found with that reference and email.');
    return wait(withDoctor(a));
  },
  cancel: (reference, email) => {
    const a = appointments.find(x => x.reference === reference.trim().toUpperCase() && x.email.toLowerCase() === email.trim().toLowerCase());
    if (!a) fail(404, 'No booking found with that reference and email.');
    if (a.status !== 'booked') fail(422, 'Only upcoming bookings can be cancelled.');
    a.status = 'cancelled';
    return wait(withDoctor(a));
  },

  login: (email, password) => {
    if (email !== ADMIN.email || password !== ADMIN.password) fail(422, 'These credentials do not match our records.', { email: ['These credentials do not match our records.'] });
    token = 'demo-' + Math.random().toString(36).slice(2);
    return wait({ token, user: { id: 1, name: ADMIN.name, email: ADMIN.email } });
  },
  logout: t => { requireAuth(t); token = null; return wait({ message: 'Logged out' }); },
  dashboard: (date, t) => {
    requireAuth(t);
    const day = appointments.filter(a => a.date === date);
    const by_status = {}; day.forEach(a => { by_status[a.status] = (by_status[a.status] || 0) + 1; });
    const today = ymd(new Date()); const week = new Date(); week.setDate(week.getDate() + 7);
    return wait({
      date, total: day.filter(a => a.status !== 'cancelled').length, by_status,
      upcoming_week: appointments.filter(a => a.status === 'booked' && a.date >= today && a.date <= ymd(week)).length,
      per_doctor: DOCTORS.map(d => ({ id: d.id, name: d.name, today_count: day.filter(a => a.doctor_id === d.id && a.status !== 'cancelled').length })),
    });
  },
  appointments: ({ date, doctor_id, status, q } = {}, t) => {
    requireAuth(t);
    const data = appointments
      .filter(a => !date || a.date === date)
      .filter(a => !doctor_id || a.doctor_id === Number(doctor_id))
      .filter(a => !status || a.status === status)
      .filter(a => !q || `${a.patient_name} ${a.reference} ${a.phone}`.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
      .map(withDoctor);
    return wait({ data, total: data.length });
  },
  updateStatus: (id, status, t) => {
    requireAuth(t);
    if (!STATUSES.includes(status)) fail(422, 'Invalid status');
    const a = appointments.find(x => x.id === id); if (!a) fail(404, 'Not found');
    a.status = status;
    return wait(withDoctor(a));
  },
};
