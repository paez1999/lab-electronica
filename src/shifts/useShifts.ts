import { useCallback, useEffect, useState } from 'react';
import { loadData, saveData } from '../storage/storage';
import { Shift } from '../types';

const STORAGE_KEY = 'shifts';

export function useShifts() {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    loadData<Shift[]>(STORAGE_KEY, []).then((saved) => {
      if (!active) return;
      setShifts(saved);
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const reload = useCallback(async () => {
    setShifts(await loadData<Shift[]>(STORAGE_KEY, []));
    setReady(true);
  }, []);

  async function persist(next: Shift[]) {
    setShifts(next);
    await saveData(STORAGE_KEY, next);
  }

  async function saveShift(shift: Shift) {
    const exists = shifts.some((item) => item.id === shift.id);
    const next = exists
      ? shifts.map((item) => (item.id === shift.id ? shift : item))
      : [...shifts, shift];
    await persist(next);
  }

  async function deleteShift(id: string) {
    await persist(shifts.filter((item) => item.id !== id));
  }

  return { shifts, ready, reload, saveShift, deleteShift };
}
