import { z } from 'zod';
import { toIso } from './campus-time';

const MAX_HOURS = 4;

export const bookingFormSchema = z
  .object({
    resourceId: z.string().min(1, 'Choose a study room.'),
    date: z.iso.date('Choose a date.'),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Choose a start time.'),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Choose an end time.'),
    purpose: z.string().trim().min(3, 'Describe the purpose in at least 3 characters.').max(120, 'Keep the purpose under 120 characters.'),
  })
  .transform(({ date, startTime, endTime, ...rest }) => ({
    ...rest,
    startTime: toIso(date, startTime),
    endTime: toIso(date, endTime),
  }))
  .superRefine((booking, ctx) => {
    const start = Date.parse(booking.startTime);
    const end = Date.parse(booking.endTime);
    const fail = (field: 'startTime' | 'endTime', message: string) =>
      ctx.addIssue({ code: 'custom', path: [field], message });
    if (start <= Date.now()) fail('startTime', 'Choose a start time in the future.');
    if (end <= start) fail('endTime', 'The end time must be after the start time.');
    else if (end - start > MAX_HOURS * 3_600_000) fail('endTime', `A booking can last at most ${MAX_HOURS} hours.`);
  });

export type NewBooking = z.output<typeof bookingFormSchema>;
export type BookingFormErrors = Partial<Record<'resourceId' | 'date' | 'startTime' | 'endTime' | 'purpose', string>>;

export function validateBookingForm(
  input: unknown,
): { booking: NewBooking; errors?: undefined } | { booking?: undefined; errors: BookingFormErrors } {
  const result = bookingFormSchema.safeParse(input);
  if (result.success) return { booking: result.data };
  const errors: BookingFormErrors = {};
  for (const issue of result.error.issues) {
    errors[issue.path[0] as keyof BookingFormErrors] ??= issue.message;
  }
  return { errors };
}
