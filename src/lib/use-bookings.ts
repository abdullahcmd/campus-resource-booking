'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { NewBooking } from './booking-form';
import { requestJson } from './http';
import type { Booking } from './types';

const BOOKINGS_KEY = ['bookings', 'mine'];
const OPTIMISTIC_PREFIX = 'optimistic-';

export const isSaving = (booking: Booking) => booking.id.startsWith(OPTIMISTIC_PREFIX);

const byStart = (a: Booking, b: Booking) => Date.parse(a.startTime) - Date.parse(b.startTime);

export function useMyBookings() {
  return useQuery({
    queryKey: BOOKINGS_KEY,
    queryFn: async () => (await requestJson<{ data: Booking[] }>('/api/bookings')).data,
  });
}

export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ booking }: { booking: NewBooking; resourceName: string }) =>
      requestJson<{ data: Booking }>('/api/bookings', 'POST', booking),

    onMutate: async ({ booking, resourceName }) => {
      // A refetch already in flight would overwrite the optimistic row.
      await queryClient.cancelQueries({ queryKey: BOOKINGS_KEY });
      const previous = queryClient.getQueryData<Booking[]>(BOOKINGS_KEY);
      const optimistic: Booking = {
        ...booking,
        id: `${OPTIMISTIC_PREFIX}${crypto.randomUUID()}`,
        resourceName,
        username: '',
        status: 'pending',
      };
      queryClient.setQueryData<Booking[]>(BOOKINGS_KEY, (current = []) => [...current, optimistic].sort(byStart));
      return { previous };
    },

    onError: (_error, _variables, context) => {
      queryClient.setQueryData(BOOKINGS_KEY, context?.previous);
    },

    onSettled: () => queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY }),
  });
}
