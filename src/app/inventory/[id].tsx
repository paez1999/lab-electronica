import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { confirmAction } from '../../utils/confirm';
import { router, useLocalSearchParams } from 'expo-router';
import { useRole } from '../../context/RoleContext';
import {
  availableCount,
  conditionLabel,
  validateItem,
  validateLoan,
} from '../../inventory/inventoryUtils';
import { useInventory } from '../../inventory/useInventory';
import { formatDate } from '../../reservations/reservationUtils';
import { InventoryItem, Loan } from '../../types';

function createId(): string {
  return Date.now().toString();
}

export default function InventoryItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { role } = useRole();
  const { items, loans, ready, saveItem, deleteItem, addLoan, returnLoan } = useInventory();

  if (id === 'new' && role !== 'admin') {
    return <Text style={styles.message}>Solo el administrador puede dar de alta material.</Text>;
  }

  if (!ready) return null;

  const existing = items.find((item) => item.id === id);
  if (id !== 'new' && !existing) {
    return <Text style={styles.message}>Material no encontrado.</Text>;
  }

  return (
    <ItemDetail
      key={id}
      item={existing}
      loans={loans}
      isAdmin={role === 'admin'}
      saveItem={saveItem}
      deleteItem={deleteItem}
      addLoan={addLoan}
      returnLoan={returnLoan}
    />
  );
}

type ItemDetailProps = {
  item?: InventoryItem;
  loans: Loan[];
  isAdmin: boolean;
  saveItem: (item: InventoryItem) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  addLoan: (loan: Loan) => Promise<void>;
  returnLoan: (id: string) => Promise<void>;
};

function ItemDetail({
  item,
  loans,
  isAdmin,
  saveItem,
  deleteItem,
  addLoan,
  returnLoan,
}: ItemDetailProps) {
  const [name, setName] = useState(item?.name ?? '');
  const [category, setCategory] = useState(item?.category ?? '');
  const [location, setLocation] = useState(item?.location ?? '');
  const [quantity, setQuantity] = useState(String(item?.quantity ?? 0));
  const [defective, setDefective] = useState(String(item?.defective ?? 0));
  const [minStock, setMinStock] = useState(String(item?.minStock ?? 0));
  const [borrower, setBorrower] = useState('');
  const [loanQuantity, setLoanQuantity] = useState('1');
  const [message, setMessage] = useState<string | null>(null);

  const activeLoans = item ? loans.filter((loan) => loan.itemId === item.id && !loan.returned) : [];
  const available = item ? availableCount(item, loans) : 0;

  async function handleSave() {
    const next: InventoryItem = {
      id: item?.id ?? createId(),
      name: name.trim(),
      category: category.trim(),
      location: location.trim(),
      quantity: Number(quantity),
      defective: Number(defective),
      minStock: Number(minStock),
    };

    const problem = validateItem(next);
    if (problem) {
      setMessage(problem);
      return;
    }

    await saveItem(next);
    router.back();
  }

  function handleDelete() {
    if (!item) return;

    confirmAction('Eliminar material', 'Se borran también sus préstamos. ¿Seguro?', 'Eliminar', async () => {
      await deleteItem(item.id);
      router.back();
    });
  }

  async function handleLoan() {
    if (!item) return;

    const amount = Number(loanQuantity);
    const who = borrower.trim();
    const problem = validateLoan(item, loans, who, amount);
    if (problem) {
      setMessage(problem);
      return;
    }

    await addLoan({
      id: createId(),
      itemId: item.id,
      quantity: amount,
      borrower: who,
      date: formatDate(new Date()),
      returned: false,
    });
    setBorrower('');
    setLoanQuantity('1');
    setMessage('Préstamo registrado.');
  }

  async function handleReturn(loanId: string) {
    await returnLoan(loanId);
    setMessage('Devolución registrada.');
  }

  if (!isAdmin && item) {
    return (
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{item.name}</Text>
        <Text>Categoría: {item.category}</Text>
        <Text>Ubicación: {item.location}</Text>
        <Text>Cantidad: {item.quantity}</Text>
        <Text>Disponibles: {available}</Text>
        <Text>Estado: {conditionLabel(item)}</Text>
        <Pressable style={styles.back} onPress={() => router.back()}>
          <Text style={styles.backText}>Volver</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{item ? 'Editar material' : 'Nuevo material'}</Text>

      <TextInput style={styles.input} placeholder="Nombre" value={name} onChangeText={setName} />
      <TextInput style={styles.input} placeholder="Categoría" value={category} onChangeText={setCategory} />
      <TextInput style={styles.input} placeholder="Ubicación" value={location} onChangeText={setLocation} />
      <TextInput
        style={styles.input}
        placeholder="Cantidad total"
        value={quantity}
        onChangeText={setQuantity}
        keyboardType="number-pad"
      />
      <TextInput
        style={styles.input}
        placeholder="Defectuosos"
        value={defective}
        onChangeText={setDefective}
        keyboardType="number-pad"
      />
      <TextInput
        style={styles.input}
        placeholder="Aviso de stock bajo (mínimo)"
        value={minStock}
        onChangeText={setMinStock}
        keyboardType="number-pad"
      />

      {message && <Text style={styles.message}>{message}</Text>}

      <Pressable style={styles.button} onPress={handleSave}>
        <Text style={styles.buttonText}>Guardar</Text>
      </Pressable>

      {item && (
        <>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Préstamos</Text>
            <Text>
              Disponibles: {available} · Estado: {conditionLabel(item)}
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Quién se lo lleva"
              value={borrower}
              onChangeText={setBorrower}
            />
            <TextInput
              style={styles.input}
              placeholder="Cantidad"
              value={loanQuantity}
              onChangeText={setLoanQuantity}
              keyboardType="number-pad"
            />
            <Pressable style={styles.button} onPress={handleLoan}>
              <Text style={styles.buttonText}>Registrar préstamo</Text>
            </Pressable>

            {activeLoans.length === 0 && <Text style={styles.empty}>No hay préstamos activos.</Text>}

            {activeLoans.map((loan) => (
              <View key={loan.id} style={styles.loan}>
                <Text>
                  {loan.borrower} · {loan.quantity} ud. · {loan.date}
                </Text>
                <Pressable onPress={() => handleReturn(loan.id)}>
                  <Text style={styles.link}>Devolver</Text>
                </Pressable>
              </View>
            ))}
          </View>

          <Pressable style={styles.danger} onPress={handleDelete}>
            <Text style={styles.buttonText}>Eliminar material</Text>
          </Pressable>
        </>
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
  message: { textAlign: 'center', color: '#2563eb' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, fontSize: 16, backgroundColor: '#fff' },
  section: { gap: 10, marginTop: 8 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold' },
  empty: { color: '#6b7280' },
  loan: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#e5e7eb' },
  link: { color: '#2563eb' },
  button: { backgroundColor: '#2563eb', padding: 14, borderRadius: 8 },
  danger: { backgroundColor: '#dc2626', padding: 14, borderRadius: 8 },
  buttonText: { color: '#fff', textAlign: 'center', fontSize: 16 },
  back: { padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#2563eb' },
  backText: { color: '#2563eb', textAlign: 'center', fontSize: 16 },
});
