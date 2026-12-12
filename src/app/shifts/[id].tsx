import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useRole } from '../../context/RoleContext';
import { days, validateShift } from '../../shifts/shiftUtils';
import { useShifts } from '../../shifts/useShifts';
import { Day, Shift } from '../../types';
import { confirmAction } from '../../utils/confirm';
import { removeAssignmentsFor } from '../../workstations/useWorkstations';

export default function ShiftFormScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { role } = useRole();
  const { shifts, ready, saveShift, deleteShift } = useShifts();

  if (role !== 'admin') {
    return <Text style={styles.message}>Solo el administrador puede editar turnos.</Text>;
  }

  if (!ready) return null;

  const existing = shifts.find((shift) => shift.id === id);
  if (id !== 'new' && !existing) {
    return <Text style={styles.message}>Turno no encontrado.</Text>;
  }

  return (
    <ShiftForm
      key={id}
      initial={existing}
      shifts={shifts}
      saveShift={saveShift}
      deleteShift={deleteShift}
    />
  );
}

type ShiftFormProps = {
  initial?: Shift;
  shifts: Shift[];
  saveShift: (shift: Shift) => Promise<void>;
  deleteShift: (id: string) => Promise<void>;
};

function ShiftForm({ initial, shifts, saveShift, deleteShift }: ShiftFormProps) {
  const [subject, setSubject] = useState(initial?.subject ?? '');
  const [teacher, setTeacher] = useState(initial?.teacher ?? '');
  const [group, setGroup] = useState(initial?.group ?? '');
  const [day, setDay] = useState<Day>(initial?.day ?? 'monday');
  const [start, setStart] = useState(initial?.start ?? '');
  const [end, setEnd] = useState(initial?.end ?? '');
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    const shift: Shift = {
      id: initial?.id ?? Date.now().toString(),
      subject: subject.trim(),
      teacher: teacher.trim(),
      group: group.trim(),
      day,
      start: start.trim(),
      end: end.trim(),
    };

    const problem = validateShift(shift, shifts);
    if (problem) {
      setError(problem);
      return;
    }

    await saveShift(shift);
    router.back();
  }

  function handleDelete() {
    if (!initial) return;

    confirmAction('Eliminar turno', '¿Seguro que quieres eliminarlo?', 'Eliminar', async () => {
      await deleteShift(initial.id);
      await removeAssignmentsFor('shift', initial.id);
      router.back();
    });
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{initial ? 'Editar turno' : 'Nuevo turno'}</Text>

      <TextInput style={styles.input} placeholder="Asignatura" value={subject} onChangeText={setSubject} />
      <TextInput style={styles.input} placeholder="Profesor" value={teacher} onChangeText={setTeacher} />
      <TextInput style={styles.input} placeholder="Grupo" value={group} onChangeText={setGroup} />

      <Text style={styles.label}>Día</Text>
      <View style={styles.row}>
        {days.map((item) => {
          const active = day === item.value;
          return (
            <Pressable
              key={item.value}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setDay(item.value)}
            >
              <Text style={active ? styles.chipTextActive : styles.chipText}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <TextInput
        style={styles.input}
        placeholder="Inicio (HH:MM)"
        value={start}
        onChangeText={setStart}
        keyboardType="numbers-and-punctuation"
      />
      <TextInput
        style={styles.input}
        placeholder="Fin (HH:MM)"
        value={end}
        onChangeText={setEnd}
        keyboardType="numbers-and-punctuation"
      />

      {error && <Text style={styles.error}>{error}</Text>}

      <Pressable style={styles.button} onPress={handleSave}>
        <Text style={styles.buttonText}>Guardar</Text>
      </Pressable>

      {initial && (
        <Pressable style={styles.danger} onPress={handleDelete}>
          <Text style={styles.buttonText}>Eliminar</Text>
        </Pressable>
      )}

      <Pressable style={styles.back} onPress={() => router.back()}>
        <Text style={styles.backText}>Cancelar</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12 },
  title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
  label: { fontSize: 16, fontWeight: '600' },
  message: { padding: 24, fontSize: 16, textAlign: 'center', marginTop: 64 },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, fontSize: 16, backgroundColor: '#fff' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: '#2563eb' },
  chipActive: { backgroundColor: '#2563eb' },
  chipText: { color: '#2563eb' },
  chipTextActive: { color: '#fff' },
  error: { color: '#dc2626' },
  button: { backgroundColor: '#2563eb', padding: 14, borderRadius: 8 },
  danger: { backgroundColor: '#dc2626', padding: 14, borderRadius: 8 },
  buttonText: { color: '#fff', textAlign: 'center', fontSize: 16 },
  back: { padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#2563eb' },
  backText: { color: '#2563eb', textAlign: 'center', fontSize: 16 },
});
