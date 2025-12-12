import mongoose, { Document, Schema } from 'mongoose';

export interface IShow extends Document {
  name: string;
  date: Date;
  time: string;
  totalSeats: number;
  availableSeats: number;
  doctor: mongoose.Types.ObjectId;
  bookedSeats: number[];
  createdAt: Date;
  updatedAt: Date;
}

const showSchema = new Schema<IShow>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    date: {
      type: Date,
      required: true,
    },
    time: {
      type: String,
      required: true,
    },
    totalSeats: {
      type: Number,
      required: true,
      min: 1,
    },
    availableSeats: {
      type: Number,
      required: true,
      min: 0,
    },
    doctor: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    bookedSeats: [{
      type: Number,
      default: [],
    }],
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

// Index for faster querying
showSchema.index({ date: 1, time: 1 });
showSchema.index({ doctor: 1, date: 1 });

// Pre-save hook to ensure availableSeats is never more than totalSeats
showSchema.pre<IShow>('save', function(next) {
  if (this.availableSeats > this.totalSeats) {
    this.availableSeats = this.totalSeats;
  }
  next();
});

export const Show = mongoose.model<IShow>('Show', showSchema);
