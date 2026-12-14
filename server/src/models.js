import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['user', 'owner'], default: 'user' }
}, { timestamps: true });

const turfSchema = new mongoose.Schema({
  name: { type: String, required: true },
  sport: { type: String, required: true },
  address: { type: String, required: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }
  },
  pricePerHour: { type: Number, required: true, min: 0 },
  openingTime: { type: String, required: true, default: '06:00' },
  closingTime: { type: String, required: true, default: '23:00' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  active: { type: Boolean, default: true }
}, { timestamps: true });
turfSchema.index({ location: '2dsphere' });

const bookingSchema = new mongoose.Schema({
  turf: { type: mongoose.Schema.Types.ObjectId, ref: 'Turf', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  status: { type: String, enum: ['held', 'confirmed', 'cancelled'], default: 'held' },
  amount: { type: Number, required: true },
  refundAmount: { type: Number, default: 0 },
  paymentStatus: { type: String, enum: ['mock_paid', 'refunded', 'none'], default: 'none' }
}, { timestamps: true });
bookingSchema.index({ turf: 1, startTime: 1, endTime: 1 }, { unique: true, partialFilterExpression: { status: { $ne: 'cancelled' } } });

export const User = mongoose.model('User', userSchema);
export const Turf = mongoose.model('Turf', turfSchema);
export const Booking = mongoose.model('Booking', bookingSchema);
