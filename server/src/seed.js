import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Turf } from './models.js';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/turfup';
await mongoose.connect(uri);
await Promise.all([User.deleteMany({}), Turf.deleteMany({})]);

const passwordHash = await bcrypt.hash('Password123!', 12);
const owner = await User.create({ name: 'Arena Owner', email: 'owner@turfup.com', passwordHash, role: 'owner' });
await Turf.insertMany([
  { name: 'Arena Eleven', sport: 'Football', address: 'Indiranagar, Bengaluru', location: { type: 'Point', coordinates: [77.6408, 12.9784] }, pricePerHour: 1200, openingTime: '06:00', closingTime: '23:00', owner: owner.id },
  { name: 'The Courtyard', sport: 'Badminton', address: 'Koramangala, Bengaluru', location: { type: 'Point', coordinates: [77.6309, 12.9352] }, pricePerHour: 650, openingTime: '06:00', closingTime: '22:00', owner: owner.id },
  { name: 'Skyline Padel', sport: 'Padel', address: 'Whitefield, Bengaluru', location: { type: 'Point', coordinates: [77.7499, 12.9698] }, pricePerHour: 950, openingTime: '07:00', closingTime: '22:00', owner: owner.id }
]);

console.log('Seeded owner@turfup.com with Password123! and 3 turfs');
await mongoose.disconnect();
