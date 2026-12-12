import { useCallback, useEffect, useState } from 'react';
import { loadData, saveData } from '../storage/storage';
import { Assignment, Incident, RepairReport, Workstation } from '../types';

const STATIONS_KEY = 'workstations';
const ASSIGNMENTS_KEY = 'workstation_assignments';
const INCIDENTS_KEY = 'workstation_incidents';
const REPAIRS_KEY = 'workstation_repairs';

function loadAll() {
  return Promise.all([
    loadData<Workstation[]>(STATIONS_KEY, []),
    loadData<Assignment[]>(ASSIGNMENTS_KEY, []),
    loadData<Incident[]>(INCIDENTS_KEY, []),
    loadData<RepairReport[]>(REPAIRS_KEY, []),
  ]);
}

export async function removeAssignmentsFor(kind: Assignment['kind'], refId: string) {
  const current = await loadData<Assignment[]>(ASSIGNMENTS_KEY, []);
  await saveData(
    ASSIGNMENTS_KEY,
    current.filter((assignment) => !(assignment.kind === kind && assignment.refId === refId)),
  );
}

export function useWorkstations() {
  const [stations, setStations] = useState<Workstation[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [repairs, setRepairs] = useState<RepairReport[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    loadAll().then(([savedStations, savedAssignments, savedIncidents, savedRepairs]) => {
      if (!active) return;
      setStations(savedStations);
      setAssignments(savedAssignments);
      setIncidents(savedIncidents);
      setRepairs(savedRepairs);
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const reload = useCallback(async () => {
    const [savedStations, savedAssignments, savedIncidents, savedRepairs] = await loadAll();
    setStations(savedStations);
    setAssignments(savedAssignments);
    setIncidents(savedIncidents);
    setRepairs(savedRepairs);
    setReady(true);
  }, []);

  async function saveStations(next: Workstation[]) {
    setStations(next);
    await saveData(STATIONS_KEY, next);
  }

  async function saveAssignments(next: Assignment[]) {
    setAssignments(next);
    await saveData(ASSIGNMENTS_KEY, next);
  }

  async function saveIncidents(next: Incident[]) {
    setIncidents(next);
    await saveData(INCIDENTS_KEY, next);
  }

  async function saveRepairs(next: RepairReport[]) {
    setRepairs(next);
    await saveData(REPAIRS_KEY, next);
  }

  async function addStation(station: Workstation) {
    await saveStations([...stations, station]);
  }

  async function deleteStation(id: string) {
    const stationIncidentIds = incidents
      .filter((incident) => incident.stationId === id)
      .map((incident) => incident.id);

    await saveStations(stations.filter((station) => station.id !== id));
    await saveAssignments(assignments.filter((assignment) => assignment.stationId !== id));
    await saveIncidents(incidents.filter((incident) => incident.stationId !== id));
    await saveRepairs(
      repairs.filter((repair) => !stationIncidentIds.includes(repair.incidentId)),
    );
  }

  async function addAssignment(assignment: Assignment) {
    await saveAssignments([...assignments, assignment]);
  }

  async function removeAssignment(id: string) {
    await saveAssignments(assignments.filter((assignment) => assignment.id !== id));
  }

  async function reportIncident(incident: Incident) {
    await saveIncidents([...incidents, incident]);
  }

  async function openRepair(repair: RepairReport) {
    await saveRepairs([...repairs, repair]);
  }

  async function closeRepair(id: string) {
    const repair = repairs.find((item) => item.id === id);
    if (!repair) return;

    await saveRepairs(
      repairs.map((item) => (item.id === id ? { ...item, done: true } : item)),
    );
    await saveIncidents(
      incidents.map((incident) =>
        incident.id === repair.incidentId ? { ...incident, resolved: true } : incident,
      ),
    );
  }

  return {
    stations,
    assignments,
    incidents,
    repairs,
    ready,
    reload,
    addStation,
    deleteStation,
    addAssignment,
    removeAssignment,
    reportIncident,
    openRepair,
    closeRepair,
  };
}
