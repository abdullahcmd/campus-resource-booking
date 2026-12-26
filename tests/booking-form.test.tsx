import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookingForm } from '@/components/booking-form';
import { BookingList } from '@/components/booking-list';

const existing = {
  id: 'b-1', resourceId: 'room-101', resourceName: 'Iqbal Room', username: 'student1',
  startTime: '2099-01-01T05:00:00.000Z', endTime: '2099-01-01T06:00:00.000Z',
  purpose: 'Existing booking', status: 'pending',
};
const reply = (status: number, body: unknown) => ({ ok: status < 400, status, json: async () => body }) as Response;

const fetchMock = jest.fn<Promise<Response>, [string, RequestInit?]>();

function renderDashboard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <BookingForm rooms={[{ id: 'room-101', name: 'Iqbal Room', building: 'Library' }]} />
      <BookingList />
    </QueryClientProvider>,
  );
}

async function fillAndSubmit() {
  const user = userEvent.setup();
  await user.selectOptions(screen.getByLabelText('Study room'), 'room-101');
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2099-01-01' } });
  fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '10:30' } });
  fireEvent.change(screen.getByLabelText('End time'), { target: { value: '11:30' } });
  await user.type(screen.getByLabelText('Purpose'), 'New booking');
  await user.click(screen.getByRole('button', { name: 'Book room' }));
}

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

describe('BookingForm', () => {
  it('shows validation messages and sends nothing when the form is empty', async () => {
    fetchMock.mockResolvedValue(reply(200, { data: [] }));
    renderDashboard();
    await userEvent.click(screen.getByRole('button', { name: 'Book room' }));

    expect(screen.getByText('Choose a study room.')).toBeInTheDocument();
    expect(screen.getByText('Choose a date.')).toBeInTheDocument();
    expect(screen.getByLabelText('Study room')).toBeInvalid();
    expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(0);
  });

  it('adds the booking at once, then rolls back and shows the API message on 409', async () => {
    const message = 'Iqbal Room is already booked from 10:00 to 11:00.';
    let answerPost: (response: Response) => void = () => {};
    fetchMock.mockImplementation((_url, init) =>
      init?.method === 'POST'
        ? new Promise((resolve) => { answerPost = resolve; })
        : Promise.resolve(reply(200, { data: [existing] })),
    );
    renderDashboard();
    await screen.findByText('Existing booking');
    await fillAndSubmit();

    const list = screen.getByRole('list', { name: 'My bookings' });
    expect(await within(list).findByText('New booking')).toBeInTheDocument();
    expect(within(list).getByText('Saving…')).toBeInTheDocument();

    answerPost(reply(409, { error: { code: 'BOOKING_OVERLAP', message } }));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    await waitFor(() => expect(within(list).queryByText('New booking')).not.toBeInTheDocument());
    expect(within(list).getByText('Existing booking')).toBeInTheDocument();
    expect(screen.getByLabelText('Purpose')).toHaveValue('New booking');
  });
});
