import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useRole } from '../../context/RoleContext';
import { subjectCoverage } from '../../inventory/inventoryUtils';
import { useInventory } from '../../inventory/useInventory';
import { Subject, SubjectNeed } from '../../types';
import { confirmAction } from '../../utils/confirm';

function createId(): string {
  return Date.now().toString();
}

export default function SubjectsScreen() {
  const { role } = useRole();
  const canEdit = role === 'admin' || role === 'profesor';
  const { items, loans, subjects, saveSubject, deleteSubject } = useInventory();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [amount, setAmount] = useState('1');
  const [needs, setNeeds] = useState<SubjectNeed[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setName('');
    setNeeds([]);
    setSelectedItemId(null);
    setAmount('1');
  }

  function handleAddNeed() {
    const quantity = Number(amount);

    if (!selectedItemId) {
      setMessage('Elige un material.');
      return;
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      setMessage('La cantidad tiene que ser un entero mayor que 0.');
      return;
    }

    if (needs.some((need) => need.itemId === selectedItemId)) {
      setMessage('Ese material ya está en la lista.');
      return;
    }

    setNeeds([...needs, { itemId: selectedItemId, quantity }]);
    setSelectedItemId(null);
    setAmount('1');
    setMessage(null);
  }

  function handleRemoveNeed(itemId: string) {
    setNeeds(needs.filter((need) => need.itemId !== itemId));
  }

  function handleEdit(subject: Subject) {
    setEditingId(subject.id);
    setName(subject.name);
    setNeeds(subject.needs);
    setSelectedItemId(null);
    setAmount('1');
    setMessage(null);
  }

  function handleDelete(subject: Subject) {
    confirmAction('Eliminar asignatura', `¿Seguro que quieres eliminar ${subject.name}?`, 'Eliminar', async () => {
      await deleteSubject(subject.id);
      if (editingId === subject.id) resetForm();
      setMessage('Asignatura eliminada.');
    });
  }

  async function handleSaveSubject() {
    const trimmed = name.trim();

    if (!trimmed || needs.length === 0) {
      setMessage('Pon un nombre y al menos un material.');
      return;
    }

    const subject: Subject = { id: editingId ?? createId(), name: trimmed, needs };
    await saveSubject(subject);
    resetForm();
    setMessage('Asignatura guardada.');
  }

  function itemName(itemId: string): string {
    return items.find((item) => item.id === itemId)?.name ?? 'Material eliminado';
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Materiales por asignatura</Text>

      {subjects.length === 0 && <Text style={styles.empty}>No hay asignaturas todavía.</Text>}

      {subjects.map((subject) => (
        <View key={subject.id} style={styles.card}>
          <Text style={styles.cardTitle}>{subject.name}</Text>
          {subjectCoverage(subject, items, loans).map((line) => (
            <Text key={line.key} style={line.ok ? styles.ok : styles.missing}>
              {line.name}: necesita {line.needed}, hay {line.available} {line.ok ? '✓' : '✗'}
            </Text>
          ))}
          {canEdit && (
            <View style={styles.actions}>
              <Pressable onPress={() => handleEdit(subject)}>
                <Text style={styles.linkPrimary}>Editar</Text>
              </Pressable>
              <Pressable onPress={() => handleDelete(subject)}>
                <Text style={styles.link}>Eliminar asignatura</Text>
              </Pressable>
            </View>
          )}
        </View>
      ))}

      {canEdit && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{editingId ? 'Editar asignatura' : 'Nueva asignatura'}</Text>
          <TextInput style={styles.input} placeholder="Nombre" value={name} onChangeText={setName} />

          <Text style={styles.label}>Material</Text>
          {items.length === 0 && (
            <Text style={styles.empty}>Primero hay que dar de alta material en el inventario.</Text>
          )}
          <View style={styles.row}>
            {items.map((item) => {
              const active = selectedItemId === item.id;
              return (
                <Pressable
                  key={item.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setSelectedItemId(item.id)}
                >
                  <Text style={active ? styles.chipTextActive : styles.chipText}>{item.name}</Text>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            style={styles.input}
            placeholder="Cantidad necesaria"
            value={amount}
            onChangeText={setAmount}
            keyboardType="number-pad"
          />
          <Pressable style={styles.buttonOutline} onPress={handleAddNeed}>
            <Text style={styles.buttonOutlineText}>Añadir material</Text>
          </Pressable>

          {needs.map((need) => (
            <View key={need.itemId} style={styles.needRow}>
              <Text>
                {itemName(need.itemId)} × {need.quantity}
              </Text>
              <Pressable onPress={() => handleRemoveNeed(need.itemId)}>
                <Text style={styles.link}>Quitar</Text>
              </Pressable>
            </View>
          ))}

          {message && <Text style={styles.message}>{message}</Text>}

          <Pressable style={styles.button} onPress={handleSaveSubject}>
            <Text style={styles.buttonText}>Guardar asignatura</Text>
          </Pressable>

          {editingId && (
            <Pressable style={styles.buttonOutline} onPress={resetForm}>
              <Text style={styles.buttonOutlineText}>Cancelar edición</Text>
            </Pressable>
          )}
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
  empty: { color: '#6b7280', textAlign: 'center' },
  card: { backgroundColor: '#fff', padding: 12, borderRadius: 8, gap: 6, borderWidth: 1, borderColor: '#e5e7eb' },
  cardTitle: { fontSize: 16, fontWeight: '600' },
  label: { fontWeight: '600' },
  ok: { color: '#15803d' },
  missing: { color: '#dc2626' },
  message: { color: '#2563eb' },
  actions: { flexDirection: 'row', gap: 16, marginTop: 4 },
  link: { color: '#dc2626' },
  linkPrimary: { color: '#2563eb' },
  needRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, fontSize: 16, backgroundColor: '#fff' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: '#2563eb' },
  chipActive: { backgroundColor: '#2563eb' },
  chipText: { color: '#2563eb' },
  chipTextActive: { color: '#fff' },
  button: { backgroundColor: '#2563eb', padding: 14, borderRadius: 8 },
  buttonText: { color: '#fff', textAlign: 'center', fontSize: 16 },
  buttonOutline: { padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#2563eb' },
  buttonOutlineText: { color: '#2563eb', textAlign: 'center', fontSize: 15 },
  back: { padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#2563eb' },
  backText: { color: '#2563eb', textAlign: 'center', fontSize: 16 },
});
