const { randomUUID } = require('node:crypto');
const { ApiError } = require('./errors');
const { formatTime } = require('./time');

const STATUS_FLOW = ['pending', 'confirmed', 'completed'];

/** Half-open intervals: a booking may start exactly when another ends. */
const overlaps = (a, b) =>
  new Date(a.startTime) < new Date(b.endTime) && new Date(a.endTime) > new Date(b.startTime);

function createBooking(store, user, input) {
  const room = store.rooms.find((r) => r.id === input.resourceId);
  if (!room) throw new ApiError(422, 'UNKNOWN_RESOURCE', 'This study room does not exist.');
  if (room.status !== 'available') {
    throw new ApiError(422, 'RESOURCE_UNAVAILABLE', `${room.name} is closed for maintenance.`);
  }

  // Check and insert are synchronous, so two requests cannot interleave here.
  const clash = store.bookings.find((b) => b.resourceId === room.id && overlaps(input, b));
  if (clash) {
    throw new ApiError(
      409,
      'BOOKING_OVERLAP',
      `${room.name} is already booked from ${formatTime(clash.startTime)} to ${formatTime(clash.endTime)}. Choose a different time.`,
    );
  }

  const booking = {
    id: randomUUID(),
    resourceId: room.id,
    resourceName: room.name,
    userId: user.id,
    username: user.username,
    startTime: new Date(input.startTime).toISOString(),
    endTime: new Date(input.endTime).toISOString(),
    purpose: input.purpose,
    status: STATUS_FLOW[0],
    createdAt: new Date().toISOString(),
  };
  store.bookings.push(booking);
  return booking;
}

function changeStatus(store, id, next) {
  const booking = store.bookings.find((b) => b.id === id);
  if (!booking) throw new ApiError(404, 'NOT_FOUND', 'Booking not found.');
  if (STATUS_FLOW.indexOf(next) <= STATUS_FLOW.indexOf(booking.status)) {
    throw new ApiError(409, 'INVALID_TRANSITION', `A ${booking.status} booking cannot be changed to ${next}.`);
  }
  booking.status = next;
  return booking;
}

module.exports = { STATUS_FLOW, overlaps, createBooking, changeStatus };
