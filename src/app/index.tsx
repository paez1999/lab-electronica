import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useRole } from '../context/RoleContext';
import { loadData, saveData } from '../storage/storage';
import { Role } from '../types';

const NAME_KEY = 'studentName';

const roles: { value: Role; label: string }[] = [
  { value: 'admin', label: 'Administrador' },
  { value: 'profesor', label: 'Profesor' },
  { value: 'alumno', label: 'Alumno' },
];

export default function RoleScreen() {
  const { login } = useRole();
  const [studentName, setStudentName] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadData<string>(NAME_KEY, '').then((saved) => {
      if (active) setStudentName(saved);
    });
    return () => {
      active = false;
    };
  }, []);

  async function enter(role: Role) {
    if (role === 'alumno') {
      const name = studentName.trim();
      if (!name) {
        setError('Escribe tu nombre para entrar como alumno.');
        return;
      }
      await saveData(NAME_KEY, name);
      login(role, name);
    } else {
      login(role);
    }

    setError(null);
    router.replace('/home');
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Laboratorio de Electrónica</Text>
      <Text style={styles.subtitle}>¿Quién eres?</Text>

      <TextInput
        style={styles.input}
        placeholder="Tu nombre (obligatorio para alumnos)"
        value={studentName}
        onChangeText={setStudentName}
      />
      {error && <Text style={styles.error}>{error}</Text>}

      {roles.map((item) => (
        <Pressable key={item.value} style={styles.button} onPress={() => enter(item.value)}>
          <Text style={styles.buttonText}>{item.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, gap: 16 },
  title: { fontSize: 24, fontWeight: 'bold', textAlign: 'center' },
  subtitle: { fontSize: 16, textAlign: 'center', marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, fontSize: 16, backgroundColor: '#fff' },
  error: { color: '#dc2626', textAlign: 'center' },
  button: { backgroundColor: '#2563eb', padding: 14, borderRadius: 8 },
  buttonText: { color: '#fff', textAlign: 'center', fontSize: 16 },
});
