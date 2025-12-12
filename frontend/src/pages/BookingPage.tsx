import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

interface Seat {
  id: string;
  seat_number: string;
  status: 'available' | 'blocked' | 'booked';
}

interface Show {
  id: string;
  title: string;
  start_time: string;
  doctor_name: string;
  specialty: string;
  duration: number;
  max_patients: number;
  location?: string;
  description?: string;
}

interface Booking {
  id: string;
  status: 'confirmed' | 'pending' | 'cancelled';
  hold_expires_at: string | null;
  patient_name: string;
  patient_age: number;
  seat_numbers: string[];
  show_id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

const USER_STORAGE_KEY = 'medqueue_user_id';

async function ensureUserId(): Promise<string> {
  const existing = window.localStorage.getItem(USER_STORAGE_KEY);
  if (existing) return existing;

  const res = await api.post('/api/admin/users', {
    name: 'Guest User',
  });
  const id = res.data.id as string;
  window.localStorage.setItem(USER_STORAGE_KEY, id);
  return id;
}

export default function BookingPage() {
  const { id: showId } = useParams<{ id: string }>();
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [step, setStep] = useState(1);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [notes, setNotes] = useState('');
  const queryClient = useQueryClient();

  useEffect(() => {
    ensureUserId().then(setUserId).catch(() => {
      setUserId(null);
    });
  }, []);

  const showQuery = useQuery<Show | null>({
    queryKey: ['show', showId],
    enabled: !!showId,
    queryFn: async () => {
      const res = await api.get(`/api/shows/${showId}`);
      return res.data;
    },
  });

  const seatsQuery = useQuery<Seat[]>({
    queryKey: ['seats', showId],
    enabled: !!showId,
    queryFn: async () => {
      const res = await api.get(`/api/shows/${showId}/seats`);
      return res.data;
    },
    refetchInterval: 30000, // Refresh seats every 30 seconds
  });

  const bookingMutation = useMutation<Booking, Error, { seats: string[]; patientName: string; patientAge: number; notes?: string }>({
    mutationFn: async ({ seats, patientName, patientAge, notes }) => {
      const res = await api.post('/api/bookings', {
        showId,
        userId,
        seats,
        patientName,
        patientAge: Number(patientAge),
        notes: notes || undefined,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['seats', showId] });
      setBookingSuccess(true);
      setStep(3);
    },
    onError: (error) => {
      console.error('Booking failed:', error);
      // Error handling will be shown in the UI
    },
  });

  const seatsGrid = useMemo(() => {
    if (!seatsQuery.data) return [];
    return seatsQuery.data;
  }, [seatsQuery.data]);

  function toggleSeat(seat: Seat) {
    if (seat.status !== 'available') return;
    setSelectedSeats((prev) =>
      prev.includes(seat.seat_number)
        ? prev.filter((s) => s !== seat.seat_number)
        : [...prev, seat.seat_number],
    );
  }

  function handleBook() {
    if (!userId || !selectedSeats.length) return;
    bookingMutation.mutate({ seats: selectedSeats });
  }

  if (showQuery.isLoading || seatsQuery.isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="spinner-border animate-spin inline-block w-8 h-8 border-4 rounded-full text-gray-500" role="status">
          <span className="sr-only">Loading...</span>
        </div>
      </div>
    );
  }

  if (!showQuery.data) {
    return (
      <div className="flex justify-center items-center h-screen">
        <h1 className="text-3xl font-bold">Show not found.</h1>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6 lg:p-8">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-3xl font-bold">{showQuery.data.title}</h1>
        <div className="text-lg text-gray-500">
          {new Date(showQuery.data.start_time).toLocaleString()}
        </div>
      </div>

      <div className="mb-4">
        <h2 className="text-lg font-medium mb-2">Select seats</h2>
        <div className="grid grid-cols-8 gap-2 max-w-xl">
          {seatsGrid.map((seat) => {
            const isSelected = selectedSeats.includes(seat.seat_number);
            const disabled = seat.status !== 'available';
            return (
              <button
                key={seat.id}
                type="button"
                onClick={() => toggleSeat(seat)}
                disabled={disabled}
                className={`h-8 rounded text-xs font-medium border border-gray-700
                  ${disabled ? 'bg-gray-800 text-gray-500 cursor-not-allowed' : ''}
                  ${isSelected ? 'bg-emerald-600 text-white' : 'bg-gray-900 text-gray-100'}`}
              >
                {seat.seat_number}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-3 mb-4">
        <button
          type="button"
          onClick={handleBook}
          disabled={!userId || !selectedSeats.length || bookingMutation.isPending}
          className="rounded bg-emerald-600 px-4 py-1.5 text-sm font-medium hover:bg-emerald-500 disabled:opacity-50"
        >
          {bookingMutation.isPending ? 'Booking...' : 'Book selected'}
        </button>
        <div className="text-sm text-gray-500">
          Selected: {selectedSeats.join(', ') || 'none'}
        </div>
      </div>

      {bookingMutation.isSuccess && bookingMutation.data && (
        <div className="mt-4 text-sm text-emerald-300">
          Booking created with status {bookingMutation.data.status}. Hold until{' '}
          {bookingMutation.data.hold_expires_at
            ? new Date(bookingMutation.data.hold_expires_at).toLocaleTimeString()
            : 'N/A'}
        </div>
      )}

      {bookingMutation.isError && (
        <div className="mt-4 text-sm text-red-400">
          Failed to create booking. Please try different seats.
        </div>
      )}
    </div>
  );
}
