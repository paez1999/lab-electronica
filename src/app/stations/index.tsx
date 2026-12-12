import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useRole } from '../../context/RoleContext';
import { useReservations } from '../../reservations/useReservations';
import { useShifts } from '../../shifts/useShifts';
import {
  StationStatus,
  stationStatus,
  statusColor,
  statusLabel,
} from '../../workstations/workstationUtils';
import { useWorkstations } from '../../workstations/useWorkstations';
import { Workstation } from '../../types';

function createId(): string {
  return Date.now().toString();
}

const statuses: StationStatus[] = ['libre', 'ocupado', 'reservado', 'averiado'];

export default function StationsScreen() {
  const { role } = useRole();
  const isAdmin = role === 'admin';
  const workstations = useWorkstations();
  const shifts = useShifts();
  const reservations = useReservations();
  const [name, setName] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const { reload: reloadStations } = workstations;
  const { reload: reloadShifts } = shifts;
  const { reload: reloadReservations } = reservations;

  useFocusEffect(
    useCallback(() => {
      reloadStations();
      reloadShifts();
      reloadReservations();
    }, [reloadStations, reloadShifts, reloadReservations]),
  );

  const context = {
    assignments: workstations.assignments,
    incidents: workstations.incidents,
    shifts: shifts.shifts,
    reservations: reservations.reservations,
  };

  const statusById = (station: Workstation) => stationStatus(station.id, context);

  const counts = statuses.map((status) => ({
    status,
    total: workstations.stations.filter((station) => statusById(station) === status).length,
  }));

  async function handleAdd() {
    const trimmed = name.trim();
    if (!trimmed) {
      setMessage('Escribe el nombre del puesto.');
      return;
    }

    await workstations.addStation({ id: createId(), name: trimmed });
    setName('');
    setMessage(null);
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Puestos de trabajo</Text>

      <View style={styles.summary}>
        {counts.map((item) => (
          <Text key={item.status} style={{ color: statusColor[item.status] }}>
            {statusLabel[item.status]}: {item.total}
          </Text>
        ))}
      </View>

      {isAdmin && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Nuevo puesto</Text>
          <TextInput style={styles.input} placeholder="Nombre (ej. P1)" value={name} onChangeText={setName} />
          {message && <Text style={styles.message}>{message}</Text>}
          <Pressable style={styles.button} onPress={handleAdd}>
            <Text style={styles.buttonText}>Añadir puesto</Text>
          </Pressable>
        </View>
      )}

      {workstations.stations.length === 0 && (
        <Text style={styles.empty}>No hay puestos todavía.</Text>
      )}

      {workstations.stations.map((station) => {
        const status = statusById(station);
        return (
          <Pressable
            key={station.id}
            style={styles.row}
            onPress={() => router.push(`/stations/${station.id}`)}
          >
            <Text style={styles.rowTitle}>{station.name}</Text>
            <Text style={[styles.badge, { backgroundColor: statusColor[status] }]}>
              {statusLabel[status]}
            </Text>
          </Pressable>
        );
      })}

      <Pressable style={styles.back} onPress={() => router.back()}>
        <Text style={styles.backText}>Volver</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12 },
  title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginBottom: 4 },
  summary: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  card: { backgroundColor: '#fff', padding: 12, borderRadius: 8, gap: 8, borderWidth: 1, borderColor: '#e5e7eb' },
  cardTitle: { fontSize: 16, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, fontSize: 16, backgroundColor: '#fff' },
  message: { color: '#2563eb' },
  button: { backgroundColor: '#2563eb', padding: 14, borderRadius: 8 },
  buttonText: { color: '#fff', textAlign: 'center', fontSize: 16 },
  empty: { textAlign: 'center', color: '#6b7280' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#e5e7eb' },
  rowTitle: { fontSize: 16, fontWeight: '600' },
  badge: { color: '#fff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  back: { padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#2563eb', marginTop: 8 },
  backText: { color: '#2563eb', textAlign: 'center', fontSize: 16 },
});
