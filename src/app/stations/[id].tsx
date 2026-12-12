import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { confirmAction } from '../../utils/confirm';
import { router, useLocalSearchParams } from 'expo-router';
import { useRole } from '../../context/RoleContext';
import { formatDate, isPastSlot } from '../../reservations/reservationUtils';
import { useReservations } from '../../reservations/useReservations';
import { days } from '../../shifts/shiftUtils';
import { useShifts } from '../../shifts/useShifts';
import { Assignment, Role } from '../../types';
import {
  stationStatus,
  statusColor,
  statusLabel,
} from '../../workstations/workstationUtils';
import { useWorkstations } from '../../workstations/useWorkstations';

function createId(): string {
  return Date.now().toString();
}

const roleLabel: Record<Role, string> = {
  admin: 'Administrador',
  profesor: 'Profesor',
  alumno: 'Alumno',
};

export default function StationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { role } = useRole();
  const isAdmin = role === 'admin';
  const workstations = useWorkstations();
  const shiftsState = useShifts();
  const reservationsState = useReservations();
  const [description, setDescription] = useState('');
  const [repairNote, setRepairNote] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const shifts = shiftsState.shifts;
  const reservations = reservationsState.reservations;

  if (!workstations.ready) return null;

  const station = workstations.stations.find((item) => item.id === id);
  if (!station) return <Text style={styles.message}>Puesto no encontrado.</Text>;

  const context = {
    assignments: workstations.assignments,
    incidents: workstations.incidents,
    shifts,
    reservations,
  };
  const status = stationStatus(station.id, context);

  const own = workstations.assignments.filter((item) => item.stationId === station.id);
  const assignedIds = new Set(own.map((item) => item.refId));
  const freeShifts = shifts.filter((shift) => !assignedIds.has(shift.id));
  const futureReservations = reservations.filter(
    (item) => !assignedIds.has(item.id) && !isPastSlot(item.date, item.start),
  );
  const stationIncidents = workstations.incidents.filter(
    (incident) => incident.stationId === station.id,
  );

  function assignmentLabel(assignment: Assignment): string {
    if (assignment.kind === 'shift') {
      const shift = shifts.find((item) => item.id === assignment.refId);
      if (!shift) return 'Turno eliminado';
      const dayLabel = days.find((item) => item.value === shift.day)?.label ?? '';
      return `${shift.subject} · Grupo ${shift.group} · ${dayLabel} ${shift.start}-${shift.end}`;
    }

    const reservation = reservations.find((item) => item.id === assignment.refId);
    if (!reservation) return 'Reserva eliminada';
    return `${reservation.student} · ${reservation.date} ${reservation.start}`;
  }

  async function handleAssign(kind: Assignment['kind'], refId: string) {
    await workstations.addAssignment({ id: createId(), stationId: station!.id, kind, refId });
  }

  async function handleReport() {
    const text = description.trim();
    if (!role) return;

    if (!text) {
      setMessage('Describe el problema.');
      return;
    }

    await workstations.reportIncident({
      id: createId(),
      stationId: station!.id,
      description: text,
      reporter: role,
      date: formatDate(new Date()),
      resolved: false,
    });
    setDescription('');
    setMessage('Incidencia notificada.');
  }

  async function handleOpenRepair(incidentId: string) {
    const note = repairNote.trim();
    if (!note) {
      setMessage('Escribe qué hay que reparar.');
      return;
    }

    await workstations.openRepair({
      id: createId(),
      incidentId,
      note,
      date: formatDate(new Date()),
      done: false,
    });
    setRepairNote('');
    setMessage('Parte abierto.');
  }

  async function handleCloseRepair(repairId: string) {
    await workstations.closeRepair(repairId);
    setMessage('Parte cerrado. Puesto reparado.');
  }

  function handleDelete() {
    confirmAction(
      'Eliminar puesto',
      'Se borran también sus asignaciones e incidencias. ¿Seguro?',
      'Eliminar',
      async () => {
        await workstations.deleteStation(station!.id);
        router.back();
      },
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{station.name}</Text>

      <Text style={[styles.badge, { backgroundColor: statusColor[status] }]}>
        {statusLabel[status]}
      </Text>

      {message && <Text style={styles.message}>{message}</Text>}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Asignaciones</Text>
        {own.length === 0 && <Text style={styles.empty}>Sin asignaciones.</Text>}
        {own.map((assignment) => (
          <View key={assignment.id} style={styles.line}>
            <Text style={styles.flex}>{assignmentLabel(assignment)}</Text>
            {isAdmin && (
              <Pressable onPress={() => workstations.removeAssignment(assignment.id)}>
                <Text style={styles.link}>Quitar</Text>
              </Pressable>
            )}
          </View>
        ))}
      </View>

      {isAdmin && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Asignar turno</Text>
          {freeShifts.length === 0 && <Text style={styles.empty}>No hay turnos libres.</Text>}
          {freeShifts.map((shift) => (
            <View key={shift.id} style={styles.line}>
              <Text style={styles.flex}>
                {shift.subject} · {shift.start}-{shift.end}
              </Text>
              <Pressable onPress={() => handleAssign('shift', shift.id)}>
                <Text style={styles.link}>Asignar</Text>
              </Pressable>
            </View>
          ))}

          <Text style={styles.cardTitle}>Asignar reserva</Text>
          {futureReservations.length === 0 && (
            <Text style={styles.empty}>No hay reservas pendientes.</Text>
          )}
          {futureReservations.map((item) => (
            <View key={item.id} style={styles.line}>
              <Text style={styles.flex}>
                {item.student} · {item.date} {item.start}
              </Text>
              <Pressable onPress={() => handleAssign('reservation', item.id)}>
                <Text style={styles.link}>Asignar</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Incidencias</Text>

        {isAdmin && (
          <TextInput
            style={styles.input}
            placeholder="Qué hay que reparar (para abrir un parte)"
            value={repairNote}
            onChangeText={setRepairNote}
          />
        )}

        {stationIncidents.length === 0 && <Text style={styles.empty}>Sin incidencias.</Text>}

        {stationIncidents.map((incident) => {
          const repairs = workstations.repairs.filter((item) => item.incidentId === incident.id);
          const hasOpenRepair = repairs.some((item) => !item.done);

          return (
            <View key={incident.id} style={styles.incident}>
              <Text style={styles.incidentTitle}>{incident.description}</Text>
              <Text>
                {roleLabel[incident.reporter]} · {incident.date} ·{' '}
                {incident.resolved ? 'Resuelta' : 'Abierta'}
              </Text>

              {repairs.map((repair) => (
                <View key={repair.id} style={styles.line}>
                  <Text style={styles.flex}>
                    Parte: {repair.note} · {repair.done ? 'Hecho' : 'En curso'}
                  </Text>
                  {isAdmin && !repair.done && (
                    <Pressable onPress={() => handleCloseRepair(repair.id)}>
                      <Text style={styles.link}>Marcar hecho</Text>
                    </Pressable>
                  )}
                </View>
              ))}

              {isAdmin && !incident.resolved && !hasOpenRepair && (
                <Pressable style={styles.buttonSmall} onPress={() => handleOpenRepair(incident.id)}>
                  <Text style={styles.buttonText}>Abrir parte</Text>
                </Pressable>
              )}
            </View>
          );
        })}
      </View>

      {role && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Notificar incidencia</Text>
          <TextInput
            style={styles.input}
            placeholder="Qué pasa en este puesto"
            value={description}
            onChangeText={setDescription}
          />
          <Pressable style={styles.button} onPress={handleReport}>
            <Text style={styles.buttonText}>Notificar</Text>
          </Pressable>
        </View>
      )}

      {isAdmin && (
        <Pressable style={styles.danger} onPress={handleDelete}>
          <Text style={styles.buttonText}>Eliminar puesto</Text>
        </Pressable>
      )}

      <Pressable style={styles.back} onPress={() => router.back()}>
        <Text style={styles.backText}>Volver</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12 },
  title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
  badge: { alignSelf: 'center', color: '#fff', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8, overflow: 'hidden', fontSize: 15 },
  message: { textAlign: 'center', color: '#2563eb' },
  card: { backgroundColor: '#fff', padding: 12, borderRadius: 8, gap: 8, borderWidth: 1, borderColor: '#e5e7eb' },
  cardTitle: { fontSize: 16, fontWeight: '600', marginTop: 4 },
  empty: { color: '#6b7280' },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
  link: { color: '#2563eb' },
  incident: { gap: 6, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#e5e7eb' },
  incidentTitle: { fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, fontSize: 16, backgroundColor: '#fff' },
  button: { backgroundColor: '#2563eb', padding: 14, borderRadius: 8 },
  buttonSmall: { backgroundColor: '#2563eb', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, alignSelf: 'flex-start' },
  buttonText: { color: '#fff', textAlign: 'center', fontSize: 15 },
  danger: { backgroundColor: '#dc2626', padding: 14, borderRadius: 8 },
  back: { padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#2563eb' },
  backText: { color: '#2563eb', textAlign: 'center', fontSize: 16 },
});
