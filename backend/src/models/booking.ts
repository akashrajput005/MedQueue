import mongoose, { Document, Schema } from 'mongoose';

export interface IBooking extends Document {
  show: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  seatNumber: number;
  patientName: string;
  patientAge: number;
  status: 'confirmed' | 'cancelled' | 'completed';
  bookingTime: Date;
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    show: {
      type: Schema.Types.ObjectId,
      ref: 'Show',
      required: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    seatNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    patientName: {
      type: String,
      required: true,
      trim: true,
    },
    patientAge: {
      type: Number,
      required: true,
      min: 0,
      max: 120,
    },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled', 'completed'],
      default: 'confirmed',
    },
    bookingTime: {
      type: Date,
      default: Date.now,
    },
    cancelledAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
      },
    },
  }
);

// Indexes for faster querying
bookingSchema.index({ show: 1, status: 1 });
bookingSchema.index({ user: 1, status: 1 });
bookingSchema.index({ show: 1, seatNumber: 1 }, { unique: true, partialFilterExpression: { status: 'confirmed' } });

// Pre-save hook to prevent duplicate seat bookings
bookingSchema.pre('save', async function(next) {
  if (this.isNew || this.isModified('seatNumber') || this.isModified('status')) {
    const existingBooking = await this.constructor.findOne({
      show: this.show,
      seatNumber: this.seatNumber,
      status: 'confirmed',
      _id: { $ne: this._id },
    });
    
    if (existingBooking) {
      throw new Error('Seat already booked');
    }
  }
  
  if (this.isModified('status') && this.status === 'cancelled' && !this.cancelledAt) {
    this.cancelledAt = new Date();
  }
  
  next();
});

// Update show's available seats when a booking is confirmed or cancelled
bookingSchema.post('save', async function(doc) {
  const Show = mongoose.model('Show');
  
  if (doc.isNew) {
    // New booking - decrement available seats
    await Show.findByIdAndUpdate(doc.show, {
      $inc: { availableSeats: -1 },
      $addToSet: { bookedSeats: doc.seatNumber },
    });
  } else if (doc.isModified('status') && doc.status === 'cancelled') {
    // Booking cancelled - increment available seats
    await Show.findByIdAndUpdate(doc.show, {
      $inc: { availableSeats: 1 },
      $pull: { bookedSeats: doc.seatNumber },
    });
  }
});

export const Booking = mongoose.model<IBooking>('Booking', bookingSchema);
