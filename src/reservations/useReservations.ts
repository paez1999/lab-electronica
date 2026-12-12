import { useCallback, useEffect, useState } from 'react';
import { loadData, saveData } from '../storage/storage';
import { Reservation } from '../types';

const STORAGE_KEY = 'reservations';

export function useReservations() {
  const [reservations, setReservations] = useState<Reservation[]>([]);

  useEffect(() => {
    let active = true;
    loadData<Reservation[]>(STORAGE_KEY, []).then((saved) => {
      if (active) setReservations(saved);
    });
    return () => {
      active = false;
    };
  }, []);

  const reload = useCallback(async () => {
    setReservations(await loadData<Reservation[]>(STORAGE_KEY, []));
  }, []);

  async function persist(next: Reservation[]) {
    setReservations(next);
    await saveData(STORAGE_KEY, next);
  }

  async function addReservation(reservation: Reservation) {
    await persist([...reservations, reservation]);
  }

  async function cancelReservation(id: string) {
    await persist(reservations.filter((item) => item.id !== id));
  }

  return { reservations, reload, addReservation, cancelReservation };
}
