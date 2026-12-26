import Link from 'next/link';

// SSG: the content is the same for everyone and changes only with a deployment.
export const dynamic = 'force-static';

const HOURS = ['09:00', '10:00', '11:00', '12:00'];

/** Columns are half hours from 09:00; line 1 is 09:00 and line 9 is 13:00. */
const SLOTS = [
  { label: 'Already booked', time: '10:00 to 11:30', column: '3 / 6', style: 'bg-ink text-white' },
  { label: 'Refused: overlaps', time: '11:00 to 12:00', column: '5 / 7', style: 'border-2 border-dashed border-busy bg-white text-busy' },
  { label: 'Accepted', time: '11:30 to 13:00', column: '6 / 9', style: 'bg-free text-white' },
];

export default function HomePage() {
  return (
    <div className="space-y-16">
      <section className="max-w-2xl space-y-6 pt-4 sm:pt-10">
        <h1 className="text-4xl leading-tight sm:text-5xl">Book a study room before you walk to it</h1>
        <p className="text-lg text-muted">
          Browse study rooms across the library, CS block and academic block, then reserve one for up to four hours.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/resources" className="btn">Browse study rooms</Link>
          <Link href="/dashboard" className="btn-quiet">See my bookings</Link>
        </div>
      </section>

      <section aria-labelledby="rule" className="space-y-5">
        <div className="max-w-2xl space-y-2">
          <h2 id="rule" className="text-2xl">One group per room at a time</h2>
          <p className="text-muted">
            A request that overlaps an existing booking is refused. You can start the moment the last group finishes.
          </p>
        </div>
        <div className="panel overflow-x-auto p-5" tabIndex={0} role="group" aria-label="Example timetable for one room">
          <div className="min-w-[40rem]">
            <div className="grid grid-cols-4 text-sm text-muted tabular-nums" aria-hidden="true">
              {HOURS.map((hour) => <span key={hour} className="border-l border-line pl-2">{hour}</span>)}
            </div>
            <ul className="mt-2 space-y-2 border-t border-line pt-3">
              {SLOTS.map((slot) => (
                <li key={slot.label} className="grid grid-cols-8">
                  <div style={{ gridColumn: slot.column }} className={`rounded-md px-3 py-2 text-sm ${slot.style}`}>
                    <span className="block font-medium">{slot.label}</span>
                    <span className="tabular-nums">{slot.time}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
