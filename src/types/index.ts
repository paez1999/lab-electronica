export type Role = 'admin' | 'profesor' | 'alumno';

export type Day = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';

export type Shift = {
  id: string;
  subject: string;
  teacher: string;
  group: string;
  day: Day;
  start: string;
  end: string;
};

export type Reservation = {
  id: string;
  date: string;
  start: string;
  student: string;
};

export type InventoryItem = {
  id: string;
  name: string;
  category: string;
  quantity: number;
  defective: number;
  minStock: number;
  location: string;
};

export type Loan = {
  id: string;
  itemId: string;
  quantity: number;
  borrower: string;
  date: string;
  returned: boolean;
};

export type SubjectNeed = {
  itemId: string;
  quantity: number;
};

export type Subject = {
  id: string;
  name: string;
  needs: SubjectNeed[];
};

export type Workstation = {
  id: string;
  name: string;
};

export type Assignment = {
  id: string;
  stationId: string;
  kind: 'shift' | 'reservation';
  refId: string;
};

export type Incident = {
  id: string;
  stationId: string;
  description: string;
  reporter: Role;
  date: string;
  resolved: boolean;
};

export type RepairReport = {
  id: string;
  incidentId: string;
  note: string;
  date: string;
  done: boolean;
};
