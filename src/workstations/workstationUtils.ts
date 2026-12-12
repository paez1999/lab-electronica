import { isPastSlot, isSlotNow } from '../reservations/reservationUtils';
import { toMinutes } from '../shifts/shiftUtils';
import { Assignment, Day, Incident, Reservation, Shift, Workstation } from '../types';

export type StationStatus = 'libre' | 'ocupado' | 'reservado' | 'averiado';

export const statusLabel: Record<StationStatus, string> = {
  libre: 'Libre',
  ocupado: 'Ocupado',
  reservado: 'Reservado',
  averiado: 'Averiado',
};

export const statusColor: Record<StationStatus, string> = {
  libre: '#15803d',
  ocupado: '#6b7280',
  reservado: '#d97706',
  averiado: '#dc2626',
};

export type StationContext = {
  assignments: Assignment[];
  incidents: Incident[];
  shifts: Shift[];
  reservations: Reservation[];
};

const dayByIndex: Partial<Record<number, Day>> = {
  1: 'monday',
  2: 'tuesday',
  3: 'wednesday',
  4: 'thursday',
  5: 'friday',
};

function isShiftNow(shift: Shift): boolean {
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  return (
    shift.day === dayByIndex[now.getDay()] &&
    toMinutes(shift.start) <= minutes &&
    minutes < toMinutes(shift.end)
  );
}

export function stationStatus(stationId: string, context: StationContext): StationStatus {
  const { assignments, incidents, shifts, reservations } = context;

  if (isBroken(stationId, incidents)) return 'averiado';

  const own = assignments.filter((assignment) => assignment.stationId === stationId);

  const busyByShift = own.some(
    (assignment) =>
      assignment.kind === 'shift' &&
      shifts.some((shift) => shift.id === assignment.refId && isShiftNow(shift)),
  );
  const busyByReservation = own.some(
    (assignment) =>
      assignment.kind === 'reservation' &&
      reservations.some((item) => item.id === assignment.refId && isSlotNow(item.date, item.start)),
  );
  if (busyByShift || busyByReservation) return 'ocupado';

  const booked = own.some(
    (assignment) =>
      assignment.kind === 'reservation' &&
      reservations.some(
        (item) => item.id === assignment.refId && !isPastSlot(item.date, item.start),
      ),
  );
  if (booked) return 'reservado';

  return 'libre';
}

export function isBroken(stationId: string, incidents: Incident[]): boolean {
  return incidents.some((incident) => incident.stationId === stationId && !incident.resolved);
}

export function operationalCount(stations: Workstation[], incidents: Incident[]): number {
  return stations.filter((station) => !isBroken(station.id, incidents)).length;
}
