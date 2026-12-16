export const TABLE_STATUS_FLOW = {
  Available: 'Occupied',
  Occupied: 'Reserved',
  Reserved: 'Available',
}

export const TABLES = [
  { number: 'T-01', seats: 4, status: 'Available' },
  { number: 'T-02', seats: 2, status: 'Occupied' },
  { number: 'T-03', seats: 4, status: 'Reserved' },
  { number: 'T-04', seats: 6, status: 'Available' },
  { number: 'T-05', seats: 2, status: 'Occupied' },
  { number: 'T-06', seats: 4, status: 'Reserved' },
  { number: 'T-07', seats: 8, status: 'Available' },
  { number: 'T-08', seats: 4, status: 'Available' },
]

export const RESERVATIONS = [
  {
    name: 'Rahim Ahmed',
    phone: '+1 (555) 318-4490',
    time: '7:00 PM',
    guests: 4,
    table: 'T-03',
    status: 'Confirmed',
  },
  {
    name: 'Sara Khan',
    phone: '+1 (555) 720-1982',
    time: '8:00 PM',
    guests: 2,
    table: 'T-06',
    status: 'Confirmed',
  },
  {
    name: 'Julian Vance',
    phone: '+1 (555) 901-3341',
    time: '8:30 PM',
    guests: 6,
    table: 'T-04',
    status: 'Pending',
  },
]

export const RESERVATION_STATUS_TONES = {
  Confirmed: 'success',
  Pending: 'warning',
}
