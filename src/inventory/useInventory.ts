import { useCallback, useEffect, useState } from 'react';
import { loadData, saveData } from '../storage/storage';
import { InventoryItem, Loan, Subject } from '../types';

const ITEMS_KEY = 'inventory_items';
const LOANS_KEY = 'inventory_loans';
const SUBJECTS_KEY = 'inventory_subjects';

function loadAll() {
  return Promise.all([
    loadData<InventoryItem[]>(ITEMS_KEY, []),
    loadData<Loan[]>(LOANS_KEY, []),
    loadData<Subject[]>(SUBJECTS_KEY, []),
  ]);
}

export function useInventory() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    loadAll().then(([savedItems, savedLoans, savedSubjects]) => {
      if (!active) return;
      setItems(savedItems);
      setLoans(savedLoans);
      setSubjects(savedSubjects);
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const reload = useCallback(async () => {
    const [savedItems, savedLoans, savedSubjects] = await loadAll();
    setItems(savedItems);
    setLoans(savedLoans);
    setSubjects(savedSubjects);
    setReady(true);
  }, []);

  async function saveItems(next: InventoryItem[]) {
    setItems(next);
    await saveData(ITEMS_KEY, next);
  }

  async function saveLoans(next: Loan[]) {
    setLoans(next);
    await saveData(LOANS_KEY, next);
  }

  async function saveSubjects(next: Subject[]) {
    setSubjects(next);
    await saveData(SUBJECTS_KEY, next);
  }

  async function saveItem(item: InventoryItem) {
    const exists = items.some((entry) => entry.id === item.id);
    const next = exists
      ? items.map((entry) => (entry.id === item.id ? item : entry))
      : [...items, item];
    await saveItems(next);
  }

  async function deleteItem(id: string) {
    await saveItems(items.filter((entry) => entry.id !== id));
    await saveLoans(loans.filter((loan) => loan.itemId !== id));
    await saveSubjects(
      subjects.map((subject) => ({
        ...subject,
        needs: subject.needs.filter((need) => need.itemId !== id),
      })),
    );
  }

  async function addLoan(loan: Loan) {
    await saveLoans([...loans, loan]);
  }

  async function returnLoan(id: string) {
    await saveLoans(loans.map((loan) => (loan.id === id ? { ...loan, returned: true } : loan)));
  }

  async function saveSubject(subject: Subject) {
    const exists = subjects.some((entry) => entry.id === subject.id);
    const next = exists
      ? subjects.map((entry) => (entry.id === subject.id ? subject : entry))
      : [...subjects, subject];
    await saveSubjects(next);
  }

  async function deleteSubject(id: string) {
    await saveSubjects(subjects.filter((subject) => subject.id !== id));
  }

  return {
    items,
    loans,
    subjects,
    ready,
    reload,
    saveItem,
    deleteItem,
    addLoan,
    returnLoan,
    saveSubject,
    deleteSubject,
  };
}
