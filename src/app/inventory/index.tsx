import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useRole } from '../../context/RoleContext';
import { availableCount, conditionLabel, isLowStock } from '../../inventory/inventoryUtils';
import { useInventory } from '../../inventory/useInventory';
import { InventoryItem } from '../../types';

export default function InventoryScreen() {
  const { role } = useRole();
  const isAdmin = role === 'admin';
  const { items, loans, reload } = useInventory();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [lowOnly, setLowOnly] = useState(false);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const categories = [...new Set(items.map((item) => item.category))].sort();
  const search = query.trim().toLowerCase();

  const visible = items.filter(
    (item) =>
      (!search || item.name.toLowerCase().includes(search)) &&
      (!category || item.category === category) &&
      (!lowOnly || isLowStock(item, loans)),
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Inventario</Text>

      <TextInput
        style={styles.input}
        placeholder="Buscar material"
        value={query}
        onChangeText={setQuery}
      />

      <View style={styles.row}>
        <Chip label="Todas" active={category === null} onPress={() => setCategory(null)} />
        {categories.map((name) => (
          <Chip key={name} label={name} active={category === name} onPress={() => setCategory(name)} />
        ))}
        <Chip label="Stock bajo" active={lowOnly} onPress={() => setLowOnly((value) => !value)} />
      </View>

      <View style={styles.row}>
        {isAdmin && (
          <Pressable style={styles.button} onPress={() => router.push('/inventory/new')}>
            <Text style={styles.buttonText}>Nuevo material</Text>
          </Pressable>
        )}
        <Pressable style={styles.buttonOutline} onPress={() => router.push('/inventory/subjects')}>
          <Text style={styles.buttonOutlineText}>Asignaturas</Text>
        </Pressable>
      </View>

      <FlatList
        style={styles.flex}
        data={visible}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={styles.empty}>No hay materiales con ese filtro.</Text>}
        renderItem={({ item }) => (
          <ItemRow
            item={item}
            available={availableCount(item, loans)}
            low={isLowStock(item, loans)}
          />
        )}
      />

      <Pressable style={styles.back} onPress={() => router.back()}>
        <Text style={styles.backText}>Volver</Text>
      </Pressable>
    </View>
  );
}

type ChipProps = {
  label: string;
  active: boolean;
  onPress: () => void;
};

function Chip({ label, active, onPress }: ChipProps) {
  return (
    <Pressable style={[styles.chip, active && styles.chipActive]} onPress={onPress}>
      <Text style={active ? styles.chipTextActive : styles.chipText}>{label}</Text>
    </Pressable>
  );
}

type ItemRowProps = {
  item: InventoryItem;
  available: number;
  low: boolean;
};

function ItemRow({ item, available, low }: ItemRowProps) {
  return (
    <Pressable style={styles.card} onPress={() => router.push(`/inventory/${item.id}`)}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{item.name}</Text>
        {low && <Text style={styles.badge}>Stock bajo</Text>}
      </View>
      <Text>
        {item.category} · {item.location}
      </Text>
      <Text>
        Disponibles: {available} de {item.quantity} · Estado: {conditionLabel(item)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12 },
  flex: { flex: 1 },
  title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, fontSize: 16, backgroundColor: '#fff' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: '#2563eb' },
  chipActive: { backgroundColor: '#2563eb' },
  chipText: { color: '#2563eb' },
  chipTextActive: { color: '#fff' },
  button: { backgroundColor: '#2563eb', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8 },
  buttonText: { color: '#fff', fontSize: 15 },
  buttonOutline: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: '#2563eb' },
  buttonOutlineText: { color: '#2563eb', fontSize: 15 },
  list: { gap: 8, paddingBottom: 16 },
  card: { backgroundColor: '#fff', padding: 12, borderRadius: 8, gap: 4, borderWidth: 1, borderColor: '#e5e7eb' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '600' },
  badge: { color: '#fff', backgroundColor: '#dc2626', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, fontSize: 12 },
  empty: { textAlign: 'center', marginTop: 24, color: '#6b7280' },
  back: { padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#2563eb' },
  backText: { color: '#2563eb', textAlign: 'center', fontSize: 16 },
});
