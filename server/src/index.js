import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Turf, Booking } from './models.js';

const app = express();
app.use(cors());
app.use(express.json());

const auth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret');
    req.user = await User.findById(payload.sub);
    if (!req.user) return res.status(401).json({ error: 'User not found' });
    next();
  } catch {
    res.status(401).json({ error: 'Invalid session' });
  }
};

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'TurfUp API' }));

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required' });
    if (await User.findOne({ email })) return res.status(409).json({ error: 'Email is already registered' });
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), role: role === 'owner' ? 'owner' : 'user' });
    const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET || 'dev-secret', { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) { res.status(400).json({ error: error.message }); }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email?.toLowerCase() });
    if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) return res.status(401).json({ error: 'Invalid email or password' });
    const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET || 'dev-secret', { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) { res.status(400).json({ error: error.message }); }
});

app.get('/api/geocode', async (req, res) => {
  const query = req.query.q;
  if (!query) return res.status(400).json({ error: 'Address query is required' });
  try {
    const url = new URL(process.env.GEOCODING_API_URL || 'https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', query); url.searchParams.set('format', 'json'); url.searchParams.set('limit', '1');
    const response = await fetch(url, { headers: { 'User-Agent': 'TurfUp/1.0' } });
    const data = await response.json();
    if (!data.length) return res.status(404).json({ error: 'Address not found' });
    res.json({ lat: Number(data[0].lat), lng: Number(data[0].lon), displayName: data[0].display_name });
  } catch (error) { res.status(502).json({ error: 'Geocoding service unavailable' }); }
});

app.get('/api/turfs', async (req, res) => {
  const filter = { active: true };
  if (req.query.sport) filter.sport = req.query.sport;
  if (req.query.userId) filter.owner = req.query.userId;
  const turfs = await Turf.find(filter).populate('owner', 'name').lean();
  res.json(turfs);
});

app.post('/api/turfs', auth, async (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Only turf owners can add turfs' });
  try {
    const turf = await Turf.create({
      ...req.body,
      location: { type: 'Point', coordinates: [req.body.lng, req.body.lat] },
      owner: req.user.id
    });
    res.status(201).json(turf);
  } catch (error) { res.status(400).json({ error: error.message }); }
});

app.get('/api/turfs/:id/slots', async (req, res) => {
  const { id } = req.params;
  const date = new Date(req.query.date || new Date());
  if (Number.isNaN(date.getTime())) return res.status(400).json({ error: 'Invalid date' });
  const turf = await Turf.findById(id);
  if (!turf) return res.status(404).json({ error: 'Turf not found' });
  const dayStart = new Date(date); dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart); dayEnd.setDate(dayEnd.getDate() + 1);
  const bookings = await Booking.find({ turf: id, status: { $ne: 'cancelled' }, startTime: { $gte: dayStart, $lt: dayEnd } }).lean();

  const [openHour, openMinute] = turf.openingTime.split(':').map(Number);
  const [closeHour, closeMinute] = turf.closingTime.split(':').map(Number);
  const slots = [];
  for (let hour = openHour; hour < closeHour || (hour === closeHour && openMinute < closeMinute); hour++) {
    const start = new Date(dayStart); start.setHours(hour, 0, 0, 0);
    const end = new Date(start); end.setHours(hour + 1, 0, 0, 0);
    if (end <= new Date()) continue;
    const booked = bookings.some(b => new Date(b.startTime).getTime() === start.getTime());
    slots.push({ start: start.toISOString(), end: end.toISOString(), booked });
  }
  res.json(slots);
});

app.get('/api/turfs/:id/weather', async (req, res) => {
  const turf = await Turf.findById(req.params.id);
  if (!turf) return res.status(404).json({ error: 'Turf not found' });
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  try {
    const url = new URL(process.env.WEATHER_API_URL || 'https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', turf.location.coordinates[1]); url.searchParams.set('longitude', turf.location.coordinates[0]);
    url.searchParams.set('hourly', 'precipitation_probability'); url.searchParams.set('timezone', 'auto'); url.searchParams.set('start_date', date); url.searchParams.set('end_date', date);
    const response = await fetch(url); const data = await response.json();
    const probabilities = data.hourly?.precipitation_probability || [];
    res.json({ hourly: probabilities.map((chance, index) => ({ time: data.hourly.time[index], chance })) });
  } catch { res.status(502).json({ error: 'Weather service unavailable' }); }
});

app.post('/api/bookings', auth, async (req, res) => {
  try {
    const { turfId, startTime, endTime } = req.body;
    const turf = await Turf.findById(turfId);
    if (!turf) return res.status(404).json({ error: 'Turf not found' });
    const start = new Date(startTime); const end = new Date(endTime);
    if (end <= start) return res.status(400).json({ error: 'Invalid booking time' });
    const booking = await Booking.create({ turf: turfId, user: req.user.id, startTime: start, endTime: end, amount: turf.pricePerHour, status: 'confirmed', paymentStatus: 'mock_paid' });
    res.status(201).json(booking);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'That slot was just booked. Please choose another.' });
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/bookings/me', auth, async (req, res) => {
  res.json(await Booking.find({ user: req.user.id }).populate('turf').sort({ startTime: -1 }).lean());
});

app.post('/api/bookings/:id/cancel', auth, async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, user: req.user.id });
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  if (booking.status === 'cancelled') return res.status(409).json({ error: 'Booking is already cancelled' });
  if (new Date(booking.startTime) <= new Date()) return res.status(400).json({ error: 'A started slot cannot be cancelled' });

  const hoursBefore = (new Date(booking.startTime) - new Date()) / 36e5;
  let refundPercent = 0;
  let highRain = false;
  try {
    const turf = await Turf.findById(booking.turf);
    if (turf) {
      const date = new Date(booking.startTime).toISOString().slice(0, 10);
      const url = new URL(process.env.WEATHER_API_URL || 'https://api.open-meteo.com/v1/forecast');
      url.searchParams.set('latitude', turf.location.coordinates[1]);
      url.searchParams.set('longitude', turf.location.coordinates[0]);
      url.searchParams.set('hourly', 'precipitation_probability');
      url.searchParams.set('timezone', 'auto');
      url.searchParams.set('start_date', date);
      url.searchParams.set('end_date', date);
      const weather = await fetch(url).then(response => response.json());
      const hour = new Date(booking.startTime).getHours();
      highRain = (weather.hourly?.precipitation_probability?.[hour] || 0) >= 60;
    }
  } catch {}
  if (highRain) refundPercent = 1;
  else if (hoursBefore >= 24) refundPercent = 1;
  else if (hoursBefore > 0) refundPercent = 0.5;
  const refundAmount = booking.amount * refundPercent;
  booking.status = 'cancelled'; booking.refundAmount = refundAmount;
  if (refundAmount > 0) booking.paymentStatus = 'refunded';
  await booking.save();
  res.json({ booking, refundAmount, refundPercent: refundPercent * 100 });
});

const port = Number(process.env.PORT || 5000);
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/turfup';
mongoose.connect(mongoUri).then(() => {
  app.listen(port, () => console.log(`TurfUp API listening on http://localhost:${port}`));
}).catch(error => {
  console.error('MongoDB connection failed:', error.message);
  process.exit(1);
});
