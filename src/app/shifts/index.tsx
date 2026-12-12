import { useCallback } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useRole } from '../../context/RoleContext';
import { days, toMinutes } from '../../shifts/shiftUtils';
import { useShifts } from '../../shifts/useShifts';
import { Shift } from '../../types';

export default function ShiftsScreen() {
  const { role } = useRole();
  const { shifts, reload } = useShifts();
  const isAdmin = role === 'admin';

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const sections = days
    .map((day) => ({
      title: day.label,
      data: shifts
        .filter((shift) => shift.day === day.value)
        .sort((a, b) => toMinutes(a.start) - toMinutes(b.start)),
    }))
    .filter((section) => section.data.length > 0);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Turnos fijos</Text>

      {isAdmin && (
        <Pressable style={styles.button} onPress={() => router.push('/shifts/new')}>
          <Text style={styles.buttonText}>Nuevo turno</Text>
        </Pressable>
      )}

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderSectionHeader={({ section }) => <Text style={styles.day}>{section.title}</Text>}
        renderItem={({ item }) => (
          <ShiftRow
            shift={item}
            onPress={isAdmin ? () => router.push(`/shifts/${item.id}`) : undefined}
          />
        )}
        ListEmptyComponent={<Text style={styles.empty}>No hay turnos todavía.</Text>}
        contentContainerStyle={styles.list}
      />

      <Pressable style={styles.back} onPress={() => router.back()}>
        <Text style={styles.backText}>Volver</Text>
      </Pressable>
    </View>
  );
}

type ShiftRowProps = {
  shift: Shift;
  onPress?: () => void;
};

function ShiftRow({ shift, onPress }: ShiftRowProps) {
  return (
    <Pressable style={styles.card} onPress={onPress}>
      <Text style={styles.cardTitle}>{shift.subject}</Text>
      <Text>{shift.teacher} · Grupo {shift.group}</Text>
      <Text>{shift.start} - {shift.end}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12 },
  title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
  button: { backgroundColor: '#2563eb', padding: 14, borderRadius: 8 },
  buttonText: { color: '#fff', textAlign: 'center', fontSize: 16 },
  list: { gap: 8, paddingBottom: 16 },
  day: { fontSize: 18, fontWeight: 'bold', marginTop: 12, marginBottom: 4 },
  card: { backgroundColor: '#fff', padding: 12, borderRadius: 8, gap: 2, borderWidth: 1, borderColor: '#e5e7eb' },
  cardTitle: { fontSize: 16, fontWeight: '600' },
  empty: { textAlign: 'center', marginTop: 24, color: '#6b7280' },
  back: { padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#2563eb' },
  backText: { color: '#2563eb', textAlign: 'center', fontSize: 16 },
});
