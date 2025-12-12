import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { FiSearch, FiFilter, FiCalendar, FiClock, FiUser, FiChevronRight } from 'react-icons/fi';
import api from '../lib/api';
import { format, parseISO, isToday, isTomorrow, isAfter, addDays } from 'date-fns';

interface Show {
  id: string;
  title: string;
  description: string;
  type: string;
  start_time: string;
  end_time: string;
  total_seats: number;
  booked_count: number;
  doctor: {
    id: string;
    name: string;
    specialty: string;
  };
}

const getDateLabel = (date: Date) => {
  if (isToday(date)) return 'Today';
  if (isTomorrow(date)) return 'Tomorrow';
  return format(date, 'EEEE, MMM d');
};

const timeSlots = [
  { label: 'Morning', start: '06:00', end: '12:00' },
  { label: 'Afternoon', start: '12:00', end: '17:00' },
  { label: 'Evening', start: '17:00', end: '21:00' },
];

export default function ShowsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);

  const { data: shows = [], isLoading } = useQuery<Show[]>({
    queryKey: ['shows'],
    queryFn: async () => {
      const res = await api.get<Show[]>('/api/shows');
      return res.data;
    },
  });

  const filteredShows = shows.filter(show => {
    const showDate = new Date(show.start_time);
    const matchesSearch = 
      show.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      show.doctor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      show.type.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDate = 
      showDate.getDate() === selectedDate.getDate() &&
      showDate.getMonth() === selectedDate.getMonth() &&
      showDate.getFullYear() === selectedDate.getFullYear();

    if (selectedTime) {
      const [startHour, startMinute] = selectedTime.split('-')[0].split(':').map(Number);
      const [endHour, endMinute] = selectedTime.split('-')[1].split(':').map(Number);
      const showHour = showDate.getHours();
      const showMinute = showDate.getMinutes();
      
      const showTime = showHour * 60 + showMinute;
      const startTime = startHour * 60 + startMinute;
      const endTime = endHour * 60 + endMinute;
      
      return matchesSearch && matchesDate && showTime >= startTime && showTime < endTime;
    }

    return matchesSearch && matchesDate;
  });

  const availableDates = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Book an Appointment
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Select a doctor and time slot that works for you
        </p>
      </div>

      {/* Search and Filter Bar */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiSearch className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Search doctors, specialties..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="inline-flex items-center px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <FiFilter className="mr-2 h-4 w-4" />
            Filters
          </button>
        </div>

        {/* Filters Dropdown */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Filter by</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Date
                </label>
                <div className="flex space-x-2 overflow-x-auto pb-2">
                  {availableDates.map((date) => (
                    <button
                      key={date.toString()}
                      onClick={() => setSelectedDate(date)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap ${
                        date.toDateString() === selectedDate.toDateString()
                          ? 'bg-blue-600 text-white'
                          : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
                      }`}
                    >
                      <div className="text-xs font-normal">{format(date, 'EEE')}</div>
                      <div className="font-medium">{format(date, 'd')}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Time of Day
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedTime('')}
                    className={`px-3 py-1.5 rounded-full text-sm ${
                      !selectedTime
                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100'
                        : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    Any Time
                  </button>
                  {timeSlots.map((slot) => (
                    <button
                      key={slot.label}
                      onClick={() => setSelectedTime(`${slot.start}-${slot.end}`)}
                      className={`px-3 py-1.5 rounded-full text-sm ${
                        selectedTime === `${slot.start}-${slot.end}`
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100'
                          : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'
                      }`}
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Shows Grid */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {getDateLabel(selectedDate)}
            {selectedTime && ` • ${selectedTime.split('-')[0]} - ${selectedTime.split('-')[1]}`}
          </h2>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {filteredShows.length} {filteredShows.length === 1 ? 'appointment' : 'appointments'} available
          </span>
        </div>

        {filteredShows.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl shadow-sm">
            <div className="mx-auto h-12 w-12 text-gray-400">
              <FiCalendar className="w-full h-full" />
            </div>
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No appointments available</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Try adjusting your search or filter to find more options.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredShows.map((show) => {
              const startTime = parseISO(show.start_time);
              const endTime = parseISO(show.end_time);
              const isAvailable = show.booked_count < show.total_seats;
              
              return (
                <div
                  key={show.id}
                  className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow duration-200"
                >
                  <div className="p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {show.title}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          {show.type} • {show.doctor.specialty}
                        </p>
                      </div>
                      <div className="flex-shrink-0 ml-4">
                        <div className="flex items-center justify-center h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-200">
                          <FiUser className="h-5 w-5" />
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
                        <FiCalendar className="flex-shrink-0 mr-2 h-4 w-4 text-gray-400" />
                        {format(startTime, 'EEEE, MMMM d, yyyy')}
                      </div>
                      <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
                        <FiClock className="flex-shrink-0 mr-2 h-4 w-4 text-gray-400" />
                        {format(startTime, 'h:mm a')} - {format(endTime, 'h:mm a')}
                      </div>
                      <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
                        <FiUser className="flex-shrink-0 mr-2 h-4 w-4 text-gray-400" />
                        Dr. {show.doctor.name}
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
                      <div className="flex items-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          isAvailable 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100'
                            : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100'
                        }`}>
                          {isAvailable ? 'Available' : 'Fully Booked'}
                        </span>
                        <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">
                          {show.total_seats - show.booked_count} of {show.total_seats} slots left
                        </span>
                      </div>
                      <Link
                        to={`/shows/${show.id}`}
                        className={`inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md shadow-sm text-white ${
                          isAvailable
                            ? 'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500'
                            : 'bg-gray-400 cursor-not-allowed'
                        }`}
                        onClick={(e) => !isAvailable && e.preventDefault()}
                      >
                        {isAvailable ? 'Book Now' : 'Fully Booked'}
                        <FiChevronRight className="ml-1 h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
