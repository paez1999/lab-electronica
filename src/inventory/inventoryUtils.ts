import { InventoryItem, Loan, Subject } from '../types';

export function loanedCount(itemId: string, loans: Loan[]): number {
  return loans
    .filter((loan) => loan.itemId === itemId && !loan.returned)
    .reduce((total, loan) => total + loan.quantity, 0);
}

export function availableCount(item: InventoryItem, loans: Loan[]): number {
  return Math.max(0, item.quantity - item.defective - loanedCount(item.id, loans));
}

export function isLowStock(item: InventoryItem, loans: Loan[]): boolean {
  return availableCount(item, loans) <= item.minStock;
}

export function conditionLabel(item: InventoryItem): string {
  return item.defective > 0 ? `${item.defective} defectuoso(s)` : 'Bueno';
}

export function validateItem(item: InventoryItem): string | null {
  if (!item.name || !item.category || !item.location) {
    return 'Rellena nombre, categoría y ubicación.';
  }

  if (![item.quantity, item.defective, item.minStock].every(Number.isInteger)) {
    return 'Las cantidades tienen que ser números enteros.';
  }

  if (item.quantity < 0 || item.defective < 0 || item.minStock < 0) {
    return 'Las cantidades no pueden ser negativas.';
  }

  if (item.defective > item.quantity) {
    return 'Los defectuosos no pueden ser más que la cantidad total.';
  }

  return null;
}

export function validateLoan(
  item: InventoryItem,
  loans: Loan[],
  borrower: string,
  quantity: number,
): string | null {
  if (!borrower) return 'Escribe quién se lleva el material.';

  if (!Number.isInteger(quantity) || quantity <= 0) {
    return 'La cantidad tiene que ser un entero mayor que 0.';
  }

  const available = availableCount(item, loans);
  if (quantity > available) {
    return `Solo quedan ${available} disponibles.`;
  }

  return null;
}

export function subjectCoverage(subject: Subject, items: InventoryItem[], loans: Loan[]) {
  return subject.needs.map((need) => {
    const item = items.find((entry) => entry.id === need.itemId);
    const available = item ? availableCount(item, loans) : 0;

    return {
      key: need.itemId,
      name: item?.name ?? 'Material eliminado',
      needed: need.quantity,
      available,
      ok: available >= need.quantity,
    };
  });
}
