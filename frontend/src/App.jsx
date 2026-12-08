import React, { useEffect, useMemo, useState } from 'react';
import { api, isDemo } from './api/index.js';
import { ymd } from './api/mock.js';
import Avatar from './Avatar.jsx';
import Icon, { SPEC_ICON } from './Icons.jsx';

/* ---------- helpers ---------- */
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const STATUS_LABEL = { booked: 'Booked', checked_in: 'Checked in', completed: 'Completed', cancelled: 'Cancelled', no_show: 'No-show' };
const lkr = n => `LKR ${new Intl.NumberFormat('en-LK').format(n)}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const longDate = s => parse(s).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const hm = t => { const [h, m] = t.slice(0, 5).split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
const nextDays = n => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return ymd(d); });

function useRoute() {
  const read = () => (window.location.hash || '#home').slice(1);
  const [r, setR] = useState(read);
  useEffect(() => { const on = () => { setR(read()); window.scrollTo(0, 0); }; window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  return r;
}

function useLoad(fn, deps) {
  const [state, set] = useState({ data: null, loading: true, error: null });
  useEffect(() => {
    let live = true;
    set(s => ({ ...s, loading: true, error: null }));
    fn().then(data => live && set({ data, loading: false, error: null }), error => live && set({ data: null, loading: false, error }));
    return () => { live = false; };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}

function useTheme() {
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('cl-theme') || ''; } catch { return ''; } });
  useEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme; else delete document.documentElement.dataset.theme;
    try { theme ? localStorage.setItem('cl-theme', theme) : localStorage.removeItem('cl-theme'); } catch { /* ignore */ }
  }, [theme]);
  const dark = theme ? theme === 'dark' : window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  return [dark, () => setTheme(dark ? 'light' : 'dark')];
}

const Spinner = ({ label = 'Loading' }) => <p className="loading" role="status"><span className="spin" />{label}…</p>;
const ErrorBox = ({ error }) => <p className="error" role="alert"><Icon name="x" size={18} />{error.message}</p>;
const SectionHead = ({ eyebrow, title, children }) => (
  <div className="sec-head"><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{children && <p className="muted">{children}</p>}</div>
);

/* ---------- layout ---------- */
function Header({ route }) {
  const [open, setOpen] = useState(false);
  const [dark, toggle] = useTheme();
  const a = (r, t) => <a href={`#${r}`} className={route === r || route.startsWith(r + '-') ? 'active' : ''} onClick={() => setOpen(false)}>{t}</a>;
  return (
    <header className="top">
      <div className="top-inner">
        <a className="brand" href="#home" aria-label="CareLane Medical Centre home">
          <span className="logo"><svg width="18" height="18" viewBox="0 0 30 30"><path d="M11 4h8v7h7v8h-7v7h-8v-7H4v-8h7z" fill="#fff" /></svg></span>
          <span>Care<em>Lane</em></span>
        </a>
        <nav className={open ? 'open' : ''}>
          {a('doctors', 'Doctors')}
          {a('manage', 'My booking')}
          {a('staff', 'Staff')}
        </nav>
        <div className="top-actions">
          <button className="icon-btn" onClick={toggle} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}><Icon name={dark ? 'sun' : 'moon'} /></button>
          <a className="btn sm glow hide-sm" href="#doctors">Book a visit <Icon name="arrow" size={16} /></a>
          <button className="icon-btn menu" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}><Icon name={open ? 'close' : 'menu'} /></button>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="foot">
      <div className="foot-inner">
        <div className="foot-brand">
          <a className="brand" href="#home"><span className="logo"><svg width="18" height="18" viewBox="0 0 30 30"><path d="M11 4h8v7h7v8h-7v7h-8v-7H4v-8h7z" fill="#fff" /></svg></span><span>Care<em>Lane</em></span></a>
          <p>Specialist care, booked in a minute. No phone queues, no waiting rooms full of guesswork.</p>
        </div>
        <div><b>Visit us</b><p><Icon name="pin" size={16} />128 Havelock Road, Colombo 5</p></div>
        <div><b>Opening hours</b><p><Icon name="clock" size={16} />Mon–Fri 8am–7pm</p><p><Icon name="clock" size={16} />Sat 9am–5pm</p></div>
        <div><b>Reception</b><p><Icon name="phone" size={16} />+94 11 555 0190</p><p><Icon name="mail" size={16} />hello@carelane.test</p></div>
        <p className="note">Demo project: CareLane is a fictional clinic and all doctors, patients and bookings are sample data.{isDemo ? ' Running on the built-in demo API.' : ''}</p>
      </div>
    </footer>
  );
}

/* ---------- home ---------- */
function NextSlotCard({ doctor }) {
  const [slot, setSlot] = useState(null);
  useEffect(() => {
    let live = true;
    (async () => {
      for (const d of nextDays(14)) {
        const r = await api.slots(doctor.id, d);
        const s = r.slots.find(x => x.available);
        if (s) { live && setSlot({ date: d, time: s.time }); return; }
      }
    })();
    return () => { live = false; };
  }, [doctor.id]);
  return (
    <div className="ticket-wrap">
      <div className="float-chip chip-a"><span className="dot live" />Live availability</div>
      <div className="float-chip chip-b"><Icon name="star" size={16} className="gold" /><b>4.9</b> patient rating</div>
      <div className="ticket">
        <div className="ticket-head">
          <Avatar doctor={doctor} size={68} />
          <div><b>{doctor.name}</b><span>{doctor.specialty.name}</span></div>
        </div>
        <div className="ticket-body">
          <span className="lbl"><Icon name="calendar" size={14} /> Next available</span>
          {slot ? <p className="when"><b>{hm(slot.time)}</b>{longDate(slot.date)}</p> : <p className="when"><b className="shimmer">--:--</b>Checking…</p>}
          <a className="btn wide glow" href={`#doctor-${doctor.id}`}>Book this slot <Icon name="arrow" size={18} /></a>
        </div>
      </div>
    </div>
  );
}

function Home() {
  const specs = useLoad(() => api.specialties(), []);
  const docs = useLoad(() => api.doctors(), []);
  return (
    <>
      <section className="hero">
        <div className="blob b1" /><div className="blob b2" /><div className="grid-bg" />
        <div className="hero-inner">
          <div className="hero-copy">
            <span className="pill-badge"><span className="dot live" />Now booking up to 30 days ahead</span>
            <h1>See a doctor this week, <span className="grad">booked in a minute.</span></h1>
            <p className="lead">Pick a specialist, choose a time that suits you and get a booking reference straight away. No phone queue.</p>
            <div className="hero-cta">
              <a className="btn lg glow" href="#doctors"><Icon name="search" size={18} />Find a doctor</a>
              <a className="btn lg ghost" href="#manage"><Icon name="ticket" size={18} />Manage a booking</a>
            </div>
            <ul className="facts">
              <li><b>6</b><span>specialists</span></li>
              <li><b>15–20<small>min</small></b><span>appointments</span></li>
              <li><b>30<small>days</small></b><span>booking window</span></li>
            </ul>
          </div>
          <div className="hero-pic">{docs.data ? <NextSlotCard doctor={docs.data[0]} /> : <Spinner />}</div>
        </div>
      </section>

      <section className="band">
        <SectionHead eyebrow="Specialties" title="Care for every part of life">Six departments under one roof, with consultants you can choose yourself.</SectionHead>
        {specs.loading ? <Spinner /> : specs.error ? <ErrorBox error={specs.error} /> : (
          <div className="spec-grid">
            {specs.data.map((s, i) => (
              <a key={s.slug} className="spec" href={`#doctors-${s.slug}`} style={{ '--i': i }}>
                <span className="spec-ico"><Icon name={SPEC_ICON[s.slug] || 'stethoscope'} size={24} /></span>
                <b>{s.name}</b><span>{s.doctors_count} {s.doctors_count === 1 ? 'doctor' : 'doctors'}</span>
                <Icon name="arrow" size={18} className="spec-go" />
              </a>
            ))}
          </div>
        )}
      </section>

      <section className="band">
        <div className="steps">
          {[
            ['search', 'Choose your doctor', 'Browse by specialty, fee, languages and weekly hours.'],
            ['calendar', 'Pick a free slot', 'Live times generated from each doctor’s schedule. Taken slots are hidden.'],
            ['shield', 'Get your reference', 'Instant confirmation you can use to view or cancel any time.'],
          ].map(([ic, t, d], i) => (
            <div key={t} className="step"><span className="step-n">0{i + 1}</span><span className="step-ico"><Icon name={ic} size={22} /></span><h3>{t}</h3><p className="muted">{d}</p></div>
          ))}
        </div>
      </section>

      <section className="band">
        <SectionHead eyebrow="Our team" title="Meet our doctors">Experienced consultants, transparent fees, paid at reception.</SectionHead>
        {docs.loading ? <Spinner /> : docs.error ? <ErrorBox error={docs.error} /> : <div className="doc-grid">{docs.data.map((d, i) => <DoctorCard key={d.id} d={d} i={i} />)}</div>}
      </section>

      <section className="band">
        <div className="cta-band">
          <div><h2>Ready when you are.</h2><p>Book in under a minute. Cancel anytime with your reference.</p></div>
          <a className="btn lg light" href="#doctors">Book an appointment <Icon name="arrow" size={18} /></a>
        </div>
      </section>
    </>
  );
}

function DoctorCard({ d, i = 0 }) {
  const days = [...new Set(d.schedules.map(s => s.weekday))];
  return (
    <article className="doc" style={{ '--i': i }}>
      <div className="doc-top">
        <Avatar doctor={d} size={76} />
        <div className="doc-info">
          <span className="spec-tag"><Icon name={SPEC_ICON[d.specialty.slug] || 'stethoscope'} size={14} />{d.specialty.name}</span>
          <h3>{d.name}</h3>
          <p className="muted">{d.qualifications}</p>
        </div>
      </div>
      <div className="doc-meta">
        <span><Icon name="award" size={15} />{d.experience_years} yrs</span>
        <span><Icon name="globe" size={15} />{(d.languages || []).length} languages</span>
      </div>
      <p className="days">{[1, 2, 3, 4, 5, 6, 0].map(n => <span key={n} className={days.includes(n) ? 'on' : ''} title={DAY_NAMES[n]}>{DAYS[n][0]}</span>)}</p>
      <div className="doc-foot"><span className="fee"><small>Consultation</small>{lkr(d.fee)}</span><a className="btn sm" href={`#doctor-${d.id}`}>Book <Icon name="arrow" size={16} /></a></div>
    </article>
  );
}

/* ---------- doctors list ---------- */
function Doctors({ slug }) {
  const [q, setQ] = useState('');
  const specs = useLoad(() => api.specialties(), []);
  const docs = useLoad(() => api.doctors({ specialty: slug, q }), [slug, q]);
  return (
    <section className="band">
      <div className="page-head">
        <span className="eyebrow">Doctors</span>
        <h1 className="title">Find the right doctor</h1>
        <p className="muted">Filter by specialty or search by name, then pick a time that works for you.</p>
      </div>
      <div className="filter-row">
        <label className="search"><Icon name="search" size={18} /><input id="doc-search" placeholder="Search by name" value={q} onChange={e => setQ(e.target.value)} aria-label="Search doctors by name" /></label>
        <div className="pills">
          <a href="#doctors" className={!slug ? 'on' : ''}>All</a>
          {specs.data?.map(s => <a key={s.slug} href={`#doctors-${s.slug}`} className={slug === s.slug ? 'on' : ''}><Icon name={SPEC_ICON[s.slug] || 'stethoscope'} size={15} />{s.name}</a>)}
        </div>
      </div>
      {docs.loading ? <Spinner /> : docs.error ? <ErrorBox error={docs.error} />
        : docs.data.length ? <div className="doc-grid">{docs.data.map((d, i) => <DoctorCard key={d.id} d={d} i={i} />)}</div>
        : <div className="empty"><Icon name="search" size={36} /><h3>No doctors match</h3><a className="btn" href="#doctors">Show all doctors</a></div>}
    </section>
  );
}

/* ---------- booking ---------- */
function Booking({ id }) {
  const doc = useLoad(() => api.doctor(id), [id]);
  const days = useMemo(() => nextDays(14), []);
  const [date, setDate] = useState(null);
  const [time, setTime] = useState(null);
  const [form, setForm] = useState({ patient_name: '', phone: '', email: '', reason: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [refresh, setRefresh] = useState(0);

  const workDays = doc.data ? new Set(doc.data.schedules.map(s => s.weekday)) : new Set();
  // Open on the first day that still has a free slot.
  useEffect(() => {
    if (!doc.data || date) return;
    let live = true;
    (async () => {
      for (const x of days.filter(d => workDays.has(parse(d).getDay()))) {
        const r = await api.slots(id, x);
        if (r.slots.some(s => s.available)) { live && setDate(x); return; }
      }
      live && setDate(days[0]);
    })();
    return () => { live = false; };
  }, [doc.data]); // eslint-disable-line
  const slots = useLoad(() => (date ? api.slots(id, date) : Promise.resolve({ slots: [] })), [id, date, refresh]);

  if (doc.loading) return <section className="band"><Spinner /></section>;
  if (doc.error) return <section className="band"><ErrorBox error={doc.error} /><a href="#doctors">Back to doctors</a></section>;
  const d = doc.data;

  const submit = async e => {
    e.preventDefault(); setBusy(true); setErrors({});
    try { setDone(await api.book({ doctor_id: d.id, date, time, ...form })); }
    catch (err) { setErrors({ ...(err.errors || {}), _: [err.message] }); if (err.errors?.time) { setTime(null); setRefresh(x => x + 1); } }
    finally { setBusy(false); }
  };

  if (done) return (
    <section className="band">
      <div className="confirm">
        <div className="check-burst"><Icon name="check" size={40} stroke={3} /></div>
        <h1>You're booked!</h1>
        <p className="muted">A confirmation for {done.patient_name} has been created.</p>
        <div className="ref-card">
          <span className="lbl">Booking reference</span>
          <b>{done.reference}</b>
        </div>
        <dl className="summary">
          <div><dt><Icon name="stethoscope" size={16} />Doctor</dt><dd>{done.doctor.name}</dd></div>
          <div><dt><Icon name="calendar" size={16} />When</dt><dd>{longDate(done.date)}, {hm(done.time)}</dd></div>
          <div><dt><Icon name="wallet" size={16} />Fee</dt><dd>{lkr(done.doctor.fee)}, paid at reception</dd></div>
        </dl>
        <p className="muted small">Keep your reference. You can use it with your email to view or cancel this booking. Please arrive 10 minutes early.</p>
        <div className="row"><a className="btn glow" href="#manage">Manage booking</a><a className="btn ghost" href="#doctors">Book another</a></div>
      </div>
    </section>
  );

  const err = k => errors[k] && <span className="field-err">{errors[k][0]}</span>;
  const step = !time ? (date ? 2 : 1) : 3;
  return (
    <section className="band">
      <div className="back-row"><a href="#doctors" className="back"><Icon name="back" size={18} />All doctors</a></div>
      <div className="book-layout">
        <aside className="profile">
          <div className="profile-cover" />
          <Avatar doctor={d} size={112} />
          <h1>{d.name}</h1>
          <span className="spec-tag"><Icon name={SPEC_ICON[d.specialty.slug] || 'stethoscope'} size={14} />{d.specialty.name}</span>
          <p className="muted small">{d.qualifications}</p>
          <p className="bio">{d.bio}</p>
          <div className="mini">
            <div><Icon name="wallet" size={18} /><span>Fee</span><b>{lkr(d.fee)}</b></div>
            <div><Icon name="award" size={18} /><span>Experience</span><b>{d.experience_years} years</b></div>
            <div><Icon name="globe" size={18} /><span>Languages</span><b>{(d.languages || []).join(', ')}</b></div>
          </div>
          <h3>Weekly hours</h3>
          <ul className="hours">{d.schedules.map((s, i) => <li key={i}><span>{DAY_NAMES[s.weekday]}</span><span>{hm(s.start_time)} – {hm(s.end_time)}</span></li>)}</ul>
        </aside>

        <div className="booker">
          <ol className="stepper">
            {['Day', 'Time', 'Details'].map((t, i) => <li key={t} className={step > i + 1 ? 'done' : step === i + 1 ? 'on' : ''}><span>{step > i + 1 ? <Icon name="check" size={14} stroke={3} /> : i + 1}</span>{t}</li>)}
          </ol>

          <div className="card">
            <h2><span className="num">1</span>Choose a day</h2>
            <div className="date-strip" role="radiogroup" aria-label="Day">
              {days.map(x => {
                const dt = parse(x); const works = workDays.has(dt.getDay());
                return (
                  <button key={x} role="radio" aria-checked={date === x} disabled={!works} className={date === x ? 'on' : ''} onClick={() => { setDate(x); setTime(null); }}>
                    <span>{DAYS[dt.getDay()]}</span><b>{dt.getDate()}</b><small>{dt.toLocaleDateString('en-GB', { month: 'short' })}</small>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card">
            <h2><span className="num">2</span>Pick a time</h2>
            {slots.loading ? <Spinner label="Checking times" /> : slots.error ? <ErrorBox error={slots.error} /> : (
              slots.data.slots.length === 0 ? <p className="muted">No clinic on this day.</p> : (
                <>
                  <div className="slots">
                    {slots.data.slots.map(s => (
                      <button key={s.time} disabled={!s.available} className={time === s.time ? 'on' : ''} onClick={() => setTime(s.time)} aria-pressed={time === s.time}>{hm(s.time)}</button>
                    ))}
                  </div>
                  <p className="tiny"><span className="dot live" />{slots.data.slots.filter(s => s.available).length} of {slots.data.slots.length} times free on {longDate(date)}</p>
                </>
              )
            )}
          </div>

          <div className="card">
            <h2><span className="num">3</span>Your details</h2>
            <form className="form" onSubmit={submit} noValidate>
              <label>Full name<input id="b-name" value={form.patient_name} onChange={e => setForm({ ...form, patient_name: e.target.value })} autoComplete="name" placeholder="e.g. Kavindi Silva" />{err('patient_name')}</label>
              <label>Phone<input id="b-phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="+94 7X XXX XXXX" />{err('phone')}</label>
              <label className="span">Email<input id="b-email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} autoComplete="email" placeholder="you@example.com" />{err('email')}</label>
              <label className="span">Reason for visit (optional)<textarea id="b-reason" rows="3" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} maxLength={500} placeholder="Briefly describe your symptoms or reason" /></label>
              {errors._ && <p className="error span" role="alert"><Icon name="x" size={18} />{errors._[0]}</p>}
              <div className="span summary-bar">
                <p>{time ? <><Icon name="clock" size={18} /><span><b>{hm(time)}</b>, {longDate(date)} with {d.name}</span></> : <span className="muted">Pick a time to continue</span>}</p>
                <button className="btn glow" disabled={!time || busy}>{busy ? 'Booking…' : <>Confirm booking <Icon name="arrow" size={18} /></>}</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- manage ---------- */
function Manage() {
  const [ref, setRef] = useState('');
  const [email, setEmail] = useState('');
  const [found, setFound] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const run = async (fn) => { setBusy(true); setError(null); try { setFound(await fn()); } catch (e) { setError(e); } finally { setBusy(false); } };
  return (
    <section className="band narrow">
      <div className="page-head center">
        <span className="hero-ico"><Icon name="ticket" size={28} /></span>
        <h1 className="title">Manage your booking</h1>
        <p className="muted">Enter the reference from your confirmation and the email you booked with.</p>
      </div>
      <form className="form panel" onSubmit={e => { e.preventDefault(); run(() => api.lookup(ref, email)); }}>
        <label>Booking reference<input id="m-ref" className="mono" value={ref} onChange={e => setRef(e.target.value.toUpperCase())} placeholder="CL-XXXXXX" /></label>
        <label>Email<input id="m-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
        <button className="btn span glow" disabled={busy || !ref || !email}><Icon name="search" size={18} />{busy ? 'Searching…' : 'Find booking'}</button>
      </form>
      {error && <ErrorBox error={error} />}
      {found && (
        <div className="panel booking-card">
          <div className="ticket-head"><Avatar doctor={found.doctor} size={60} /><div><b>{found.doctor.name}</b><span>{found.doctor.specialty.name}</span></div></div>
          <dl className="summary">
            <div><dt>Reference</dt><dd className="mono">{found.reference}</dd></div>
            <div><dt>When</dt><dd>{longDate(found.date)}, {hm(found.time)}</dd></div>
            <div><dt>Patient</dt><dd>{found.patient_name}</dd></div>
            <div><dt>Status</dt><dd><span className={`badge ${found.status}`}>{STATUS_LABEL[found.status]}</span></dd></div>
          </dl>
          {found.status === 'booked' && <button className="btn danger" disabled={busy} onClick={() => run(() => api.cancel(found.reference, email))}>Cancel this booking</button>}
        </div>
      )}
      {isDemo && <p className="tiny center">Demo tip: book any slot first, then look it up here with its reference.</p>}
    </section>
  );
}

/* ---------- staff ---------- */
function Staff() {
  const [token, setToken] = useState(() => { try { return sessionStorage.getItem('cl-token'); } catch { return null; } });
  const keep = t => { setToken(t); try { t ? sessionStorage.setItem('cl-token', t) : sessionStorage.removeItem('cl-token'); } catch { /* ignore */ } };
  return token ? <Dashboard token={token} onLogout={() => { api.logout(token).catch(() => {}); keep(null); }} onExpired={() => keep(null)} /> : <Login onLogin={keep} />;
}

function Login({ onLogin }) {
  const [email, setEmail] = useState(isDemo ? 'admin@carelane.test' : '');
  const [password, setPassword] = useState(isDemo ? 'password' : '');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault(); setBusy(true); setError(null);
    try { onLogin((await api.login(email, password)).token); } catch (err) { setError(err); } finally { setBusy(false); }
  };
  return (
    <section className="band narrow login-wrap">
      <div className="login-card">
        <div className="page-head center">
          <span className="hero-ico"><Icon name="shield" size={28} /></span>
          <h1 className="title">Staff sign in</h1>
          <p className="muted">Front desk access to today’s appointments.</p>
        </div>
        <form className="form one" onSubmit={submit}>
          <label>Email<input id="s-email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" /></label>
          <label>Password<input id="s-pass" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" /></label>
          {error && <ErrorBox error={error} />}
          <button className="btn glow" disabled={busy}><Icon name="login" size={18} />{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        {isDemo && <p className="tiny center">Demo account is filled in: admin@carelane.test / password</p>}
      </div>
    </section>
  );
}

function Dashboard({ token, onLogout, onExpired }) {
  const [date, setDate] = useState(ymd(new Date()));
  const [doctorId, setDoctorId] = useState('');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [tick, setTick] = useState(0);
  const docs = useLoad(() => api.doctors(), []);
  const stats = useLoad(() => api.dashboard(date, token), [date, tick]);
  const list = useLoad(() => api.appointments({ date, doctor_id: doctorId, status, q }, token), [date, doctorId, status, q, tick]);
  useEffect(() => { if (stats.error?.status === 401 || list.error?.status === 401) onExpired(); }, [stats.error, list.error]); // eslint-disable-line

  const change = async (id, s) => { await api.updateStatus(id, s, token); setTick(t => t + 1); };
  const shift = n => { const d = parse(date); d.setDate(d.getDate() + n); setDate(ymd(d)); };
  const s = stats.data;
  const kpis = s ? [
    ['Appointments', s.total, 'calendar', 'k1'],
    ['Checked in', s.by_status.checked_in || 0, 'users', 'k2'],
    ['Completed', s.by_status.completed || 0, 'check', 'k3'],
    ['Booked next 7 days', s.upcoming_week, 'activity', 'k4'],
  ] : [];
  const maxLoad = s ? Math.max(1, ...s.per_doctor.map(p => p.today_count)) : 1;

  return (
    <section className="band dash">
      <div className="dash-head">
        <div>
          <span className="eyebrow">Front desk</span>
          <h1 className="title">{longDate(date)}</h1>
        </div>
        <div className="day-nav">
          <button className="icon-btn" onClick={() => shift(-1)} aria-label="Previous day"><Icon name="left" /></button>
          <input id="d-date" type="date" value={date} onChange={e => e.target.value && setDate(e.target.value)} aria-label="Date" />
          <button className="icon-btn" onClick={() => shift(1)} aria-label="Next day"><Icon name="right" /></button>
          <button className="btn ghost sm" onClick={() => setDate(ymd(new Date()))}>Today</button>
          <button className="btn ghost sm" onClick={onLogout}><Icon name="logout" size={16} />Sign out</button>
        </div>
      </div>

      <div className="kpis">{kpis.map(([k, v, ic, cls]) => <div key={k} className={`kpi ${cls}`}><span className="kpi-ico"><Icon name={ic} size={20} /></span><div><span>{k}</span><b>{v}</b></div></div>)}</div>

      <div className="dash-grid">
        <div className="panel">
          <div className="list-tools">
            <label className="search"><Icon name="search" size={18} /><input id="d-q" placeholder="Search patient, phone or reference" value={q} onChange={e => setQ(e.target.value)} aria-label="Search appointments" /></label>
            <select id="d-doc" value={doctorId} onChange={e => setDoctorId(e.target.value)} aria-label="Doctor"><option value="">All doctors</option>{docs.data?.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
            <select id="d-status" value={status} onChange={e => setStatus(e.target.value)} aria-label="Status"><option value="">All statuses</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </div>
          {list.loading && !list.data ? <Spinner /> : list.error ? <ErrorBox error={list.error} /> : list.data.data.length === 0 ? <div className="empty slim"><Icon name="calendar" size={32} /><p className="muted">No appointments for this day and filter.</p></div> : (
            <div className="scroll">
              <table className="table">
                <thead><tr><th>Time</th><th>Patient</th><th>Doctor</th><th>Ref</th><th>Status</th></tr></thead>
                <tbody>{list.data.data.map(a => (
                  <tr key={a.id} className={a.status}>
                    <td className="nowrap"><span className="time-chip">{hm(a.time)}</span></td>
                    <td><b>{a.patient_name}</b><br /><span className="muted small">{a.phone}</span></td>
                    <td><div className="cell-doc"><Avatar doctor={a.doctor} size={32} /><div>{a.doctor.name}<br /><span className="muted small">{a.doctor.specialty.name}</span></div></div></td>
                    <td className="mono nowrap">{a.reference}</td>
                    <td><select className={`badge ${a.status}`} value={a.status} onChange={e => change(a.id, e.target.value)} aria-label={`Status for ${a.patient_name}`}>
                      {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
                  </tr>))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <aside className="panel">
          <h3>Patients per doctor</h3>
          {s ? s.per_doctor.map(p => (
            <div key={p.id} className="bar-row">
              <span>{p.name.replace('Dr. ', '')}</span>
              <div className="bar"><i style={{ width: `${(p.today_count / maxLoad) * 100}%` }} /></div>
              <b>{p.today_count}</b>
            </div>
          )) : <Spinner />}
        </aside>
      </div>
    </section>
  );
}

/* ---------- app ---------- */
export default function App() {
  const route = useRoute();
  let page;
  if (route.startsWith('doctor-')) page = <Booking id={Number(route.slice(7))} />;
  else if (route.startsWith('doctors-')) page = <Doctors slug={route.slice(8)} />;
  else if (route === 'doctors') page = <Doctors />;
  else if (route === 'manage') page = <Manage />;
  else if (route === 'staff') page = <Staff />;
  else page = <Home />;
  return (<><Header route={route} /><main key={route.split('-')[0]} className="page">{page}</main><Footer /></>);
}
