import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useRole } from '../../context/RoleContext';
import { useReservations } from '../../reservations/useReservations';
import {
  CAPACITY,
  countReserved,
  getFreeSlots,
  getNextWeekdays,
  isPastSlot,
  slotEnd,
} from '../../reservations/reservationUtils';
import { useShifts } from '../../shifts/useShifts';
import { removeAssignmentsFor, useWorkstations } from '../../workstations/useWorkstations';
import { operationalCount } from '../../workstations/workstationUtils';

function createId(): string {
  return Date.now().toString();
}

export default function FreeAccessScreen() {
  const { role, userName } = useRole();
  const isStudent = role === 'alumno';
  const { shifts, reload: reloadShifts } = useShifts();
  const { reservations, reload: reloadReservations, addReservation, cancelReservation } =
    useReservations();
  const { stations, incidents, reload: reloadStations } = useWorkstations();
  const [message, setMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      reloadShifts();
      reloadReservations();
      reloadStations();
    }, [reloadShifts, reloadReservations, reloadStations]),
  );

  // si no hay puestos creados se usa el aforo por defecto
  const usingDefault = stations.length === 0;
  const capacity = usingDefault ? CAPACITY : operationalCount(stations, incidents);

  const weekdays = getNextWeekdays(7);
  const mine = reservations.filter(
    (item) => item.student === userName && !isPastSlot(item.date, item.start),
  );

  async function handleReserve(date: string, start: string) {
    if (!userName) {
      setMessage('Vuelve a entrar como alumno indicando tu nombre.');
      return;
    }

    const alreadyBooked = reservations.some(
      (item) => item.student === userName && item.date === date && item.start === start,
    );
    if (alreadyBooked) {
      setMessage('Ya tienes una reserva en esa franja.');
      return;
    }

    if (countReserved(reservations, date, start) >= capacity) {
      setMessage('Esa franja está completa.');
      return;
    }

    await addReservation({ id: createId(), date, start, student: userName });
    setMessage('Reserva hecha.');
  }

  async function handleCancel(id: string) {
    await cancelReservation(id);
    await removeAssignmentsFor('reservation', id);
    setMessage('Reserva cancelada.');
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Acceso libre</Text>

      <Text style={styles.info}>
        {usingDefault
          ? `Aforo por defecto: ${CAPACITY} plazas (no hay puestos dados de alta).`
          : `Aforo: ${capacity} plazas (puestos operativos de ${stations.length}).`}
      </Text>

      {isStudent && <Text style={styles.info}>Reservando como: {userName}</Text>}

      {message && <Text style={styles.message}>{message}</Text>}

      {weekdays.map((info) => {
        const slots = getFreeSlots(info.day, shifts).filter(
          (start) => !isPastSlot(info.date, start),
        );

        return (
          <View key={info.date} style={styles.day}>
            <Text style={styles.dayTitle}>
              {info.label} {info.date}
            </Text>

            {slots.length === 0 && <Text style={styles.empty}>Sin franjas libres.</Text>}

            {slots.map((start) => {
              const left = Math.max(0, capacity - countReserved(reservations, info.date, start));
              const full = left === 0;

              return (
                <View key={start} style={styles.slot}>
                  <View>
                    <Text style={styles.slotTime}>
                      {start} - {slotEnd(start)}
                    </Text>
                    <Text>
                      {left} de {capacity} plazas libres
                    </Text>
                  </View>

                  {isStudent && (
                    <Pressable
                      style={[styles.button, full && styles.disabled]}
                      disabled={full}
                      onPress={() => handleReserve(info.date, start)}
                    >
                      <Text style={styles.buttonText}>Reservar</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>
        );
      })}

      {isStudent && (
        <View style={styles.day}>
          <Text style={styles.dayTitle}>Mis reservas</Text>

          {mine.length === 0 && <Text style={styles.empty}>No tienes reservas.</Text>}

          {mine.map((item) => (
            <View key={item.id} style={styles.slot}>
              <Text>
                {item.date} · {item.start} - {slotEnd(item.start)}
              </Text>
              <Pressable onPress={() => handleCancel(item.id)}>
                <Text style={styles.cancel}>Cancelar</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <Pressable style={styles.back} onPress={() => router.back()}>
        <Text style={styles.backText}>Volver</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12 },
  title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
  info: { textAlign: 'center', color: '#374151' },
  message: { textAlign: 'center', color: '#2563eb' },
  day: { gap: 8, marginTop: 8 },
  dayTitle: { fontSize: 18, fontWeight: 'bold' },
  empty: { color: '#6b7280' },
  slot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#e5e7eb' },
  slotTime: { fontSize: 16, fontWeight: '600' },
  button: { backgroundColor: '#2563eb', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 },
  disabled: { backgroundColor: '#9ca3af' },
  buttonText: { color: '#fff', fontSize: 15 },
  cancel: { color: '#dc2626', fontSize: 15 },
  back: { padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#2563eb', marginTop: 8 },
  backText: { color: '#2563eb', textAlign: 'center', fontSize: 16 },
});
