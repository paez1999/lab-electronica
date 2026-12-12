import { Day, Shift } from '../types';

export const days: { value: Day; label: string }[] = [
  { value: 'monday', label: 'Lunes' },
  { value: 'tuesday', label: 'Martes' },
  { value: 'wednesday', label: 'Miércoles' },
  { value: 'thursday', label: 'Jueves' },
  { value: 'friday', label: 'Viernes' },
];

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidTime(time: string): boolean {
  return timePattern.test(time);
}

export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function findOverlap(shift: Shift, shifts: Shift[]): Shift | undefined {
  return shifts.find(
    (other) =>
      other.id !== shift.id &&
      other.day === shift.day &&
      toMinutes(shift.start) < toMinutes(other.end) &&
      toMinutes(other.start) < toMinutes(shift.end),
  );
}

export function validateShift(shift: Shift, shifts: Shift[]): string | null {
  if (!shift.subject || !shift.teacher || !shift.group) {
    return 'Rellena asignatura, profesor y grupo.';
  }

  if (!isValidTime(shift.start) || !isValidTime(shift.end)) {
    return 'La hora tiene que tener formato HH:MM.';
  }

  if (toMinutes(shift.start) >= toMinutes(shift.end)) {
    return 'La hora de fin tiene que ser posterior a la de inicio.';
  }

  const overlap = findOverlap(shift, shifts);
  if (overlap) {
    return `Se solapa con ${overlap.subject} (${overlap.start}-${overlap.end}).`;
  }

  return null;
}
