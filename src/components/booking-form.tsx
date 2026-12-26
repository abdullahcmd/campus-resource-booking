'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { validateBookingForm, type BookingFormErrors } from '@/lib/booking-form';
import { campusToday } from '@/lib/campus-time';
import { useCreateBooking } from '@/lib/use-bookings';
import { useHydrated } from '@/lib/use-hydrated';

export type RoomOption = { id: string; name: string; building: string };

type FieldProps = {
  name: keyof BookingFormErrors;
  label: string;
  error?: string;
  children: (props: { id: string; name: string; className: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode;
};

function Field({ name, label, error, children }: FieldProps) {
  const errorId = `${name}-error`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={name} className="font-medium">{label}</label>
      {children({ id: name, name, className: 'field', 'aria-invalid': !!error, 'aria-describedby': error && errorId })}
      {error && <p id={errorId} className="text-sm text-busy">{error}</p>}
    </div>
  );
}

export function BookingForm({ rooms, initialRoomId = '' }: { rooms: RoomOption[]; initialRoomId?: string }) {
  const createBooking = useCreateBooking();
  const hydrated = useHydrated();
  const [errors, setErrors] = useState<BookingFormErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const result = validateBookingForm(Object.fromEntries(new FormData(form)));
    setErrors(result.errors ?? {});
    if (!result.booking) {
      createBooking.reset();
      const firstInvalid = Object.keys(result.errors)[0];
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    const { booking } = result;
    const resourceName = rooms.find((room) => room.id === booking.resourceId)?.name ?? 'Study room';
    // Input is kept on failure so that only the time needs changing.
    createBooking.mutate({ booking, resourceName }, { onSuccess: () => form.reset() });
  }

  return (
    <form noValidate onSubmit={handleSubmit} aria-labelledby="booking-form-title" className="panel space-y-5 p-6">
      <h2 id="booking-form-title" className="text-xl">Book a room</h2>

      {createBooking.isError && (
        <div role="alert" className="border-l-4 border-busy bg-busy/5 p-3">
          <p className="font-medium text-busy">Your booking was not made</p>
          <p>{createBooking.error.message}</p>
        </div>
      )}
      {createBooking.isSuccess && <p role="status" className="border-l-4 border-free bg-free/5 p-3 text-free">Booking saved. Staff will confirm it.</p>}

      <Field name="resourceId" label="Study room" error={errors.resourceId}>
        {(props) => (
          <select {...props} defaultValue={initialRoomId}>
            <option value="">Choose a room</option>
            {rooms.map((room) => <option key={room.id} value={room.id}>{room.name}, {room.building}</option>)}
          </select>
        )}
      </Field>
      <Field name="date" label="Date" error={errors.date}>
        {(props) => <input {...props} type="date" min={campusToday()} suppressHydrationWarning />}
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field name="startTime" label="Start time" error={errors.startTime}>{(props) => <input {...props} type="time" />}</Field>
        <Field name="endTime" label="End time" error={errors.endTime}>{(props) => <input {...props} type="time" />}</Field>
      </div>
      <Field name="purpose" label="Purpose" error={errors.purpose}>
        {(props) => <input {...props} type="text" maxLength={120} autoComplete="off" />}
      </Field>
      {/* Before hydration the browser would submit the form itself and lose the booking. */}
      <button type="submit" disabled={!hydrated || createBooking.isPending} className="btn w-full">
        {createBooking.isPending ? 'Booking…' : 'Book room'}
      </button>
    </form>
  );
}
