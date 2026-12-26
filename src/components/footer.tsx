import { student } from '@/config/student';

export function Footer() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-4 py-6 text-sm text-muted sm:px-6">
        <p>
          <span className="font-medium text-ink">{student.name}</span>, {student.registrationNumber}
        </p>
        <p>CSC337 Advanced Web Technologies</p>
      </div>
    </footer>
  );
}
