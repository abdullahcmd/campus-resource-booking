const bcrypt = require('bcryptjs');
const { randomUUID } = require('node:crypto');
const { campusDate, campusDateTime } = require('./time');

const room = (id, name, building, floor, capacity, features, description, status = 'available') => ({
  id, name, building, floor, capacity, features, description, status,
});

const ROOMS = [
  room('room-101', 'Iqbal Room', 'Library', 1, 4, ['Whiteboard', 'Power outlets'], 'A quiet four-seat room beside the reference section, suited to small revision groups.'),
  room('room-102', 'Jinnah Room', 'Library', 1, 6, ['Whiteboard', 'Display screen'], 'Six seats around one table with a wall display for walking through slides or code.'),
  room('room-103', 'Faiz Room', 'Library', 1, 2, ['Power outlets'], 'A two-seat room for pair work, interviews or a call you need to take in private.'),
  room('room-201', 'Salam Room', 'Library', 2, 8, ['Whiteboard', 'Display screen', 'Video conferencing'], 'The largest library room, with a camera and microphone for joining remote group members.'),
  room('room-202', 'Sadequain Room', 'Library', 2, 6, ['Whiteboard', 'Natural light'], 'A bright corner room with a full-width whiteboard for planning and sketching.'),
  room('room-203', 'Bano Room', 'Library', 2, 4, ['Power outlets', 'Natural light'], 'Four seats by the window on the silent floor. Please keep voices low.'),
  room('room-301', 'Networks Lab Annex', 'CS Block', 3, 6, ['Display screen', 'Wired Ethernet'], 'Next to the networks lab, with wired ports at every seat for practical work.'),
  room('room-302', 'Compiler Room', 'CS Block', 3, 4, ['Whiteboard', 'Power outlets'], 'A project room for final-year teams, a short walk from the faculty offices.'),
  room('room-303', 'Turing Room', 'CS Block', 3, 10, ['Whiteboard', 'Display screen', 'Video conferencing'], 'Ten seats for full project teams, demo rehearsals and supervisor meetings.'),
  room('room-304', 'Hopper Room', 'CS Block', 3, 6, ['Display screen', 'Power outlets'], 'Closed while the air conditioning is replaced.', 'maintenance'),
  room('room-401', 'Seminar Pod A', 'Academic Block', 4, 5, ['Whiteboard'], 'A glass-walled pod in the seminar corridor for short discussions between classes.'),
  room('room-402', 'Seminar Pod B', 'Academic Block', 4, 5, ['Whiteboard', 'Power outlets'], 'The twin of Pod A, with power at the table for longer sessions.'),
  room('room-403', 'Presentation Room', 'Academic Block', 4, 12, ['Display screen', 'Lectern', 'Whiteboard'], 'Set out in rows with a lectern, for practising presentations in front of an audience.'),
  room('room-404', 'Reading Room', 'Academic Block', 4, 3, ['Natural light'], 'Closed for repainting.', 'maintenance'),
];

/**
 * In-memory repository. Data resets when the process restarts, which is
 * deliberate for a demo service; replace this module to use a database.
 */
function createStore() {
  const users = [
    { id: 'user-1', username: 'student1', role: 'student', passwordHash: bcrypt.hashSync('pass1234', 8) },
    { id: 'user-2', username: 'staff1', role: 'staff', passwordHash: bcrypt.hashSync('pass1234', 8) },
  ];
  const tomorrow = campusDate(1);
  const bookings = [
    {
      id: randomUUID(),
      resourceId: 'room-101',
      resourceName: 'Iqbal Room',
      userId: 'user-1',
      username: 'student1',
      startTime: campusDateTime(tomorrow, '10:00'),
      endTime: campusDateTime(tomorrow, '11:30'),
      purpose: 'Database systems revision',
      status: 'pending',
      createdAt: new Date().toISOString(),
    },
  ];
  return { users, rooms: ROOMS, bookings };
}

module.exports = { createStore };
