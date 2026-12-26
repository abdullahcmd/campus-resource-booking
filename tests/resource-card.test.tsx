import { render, screen } from '@testing-library/react';
import { ResourceCard } from '@/components/resource-card';
import type { Resource } from '@/lib/types';

const room: Resource = {
  id: 'room-101',
  name: 'Iqbal Room',
  building: 'Library',
  floor: 1,
  capacity: 4,
  features: ['Whiteboard'],
  description: 'A quiet room.',
  status: 'available',
};

describe('ResourceCard', () => {
  it('shows that an available room is open and links to its page', () => {
    render(<ResourceCard resource={room} />);
    expect(screen.getByText('Open for booking')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Iqbal Room' })).toHaveAttribute('href', '/resources/room-101');
  });

  it('shows that a room under maintenance is closed', () => {
    render(<ResourceCard resource={{ ...room, status: 'maintenance' }} />);
    expect(screen.getByText('Closed for maintenance')).toBeInTheDocument();
    expect(screen.queryByText('Open for booking')).not.toBeInTheDocument();
  });
});
