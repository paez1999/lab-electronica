import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Href, router } from 'expo-router';
import { useRole } from '../context/RoleContext';
import { Role } from '../types';

type MenuItem = {
  label: string;
  route: Href;
  roles: Role[];
};

const menu: MenuItem[] = [
  { label: 'Turnos fijos', route: '/shifts', roles: ['admin', 'profesor'] },
  { label: 'Acceso libre', route: '/free', roles: ['admin', 'profesor', 'alumno'] },
  { label: 'Inventario', route: '/inventory', roles: ['admin', 'profesor', 'alumno'] },
  { label: 'Puestos de trabajo', route: '/stations', roles: ['admin', 'profesor', 'alumno'] },
];

export default function HomeScreen() {
  const { role, userName, logout: clearRole } = useRole();
  const items = menu.filter((item) => role !== null && item.roles.includes(role));

  function logout() {
    clearRole();
    router.replace('/');
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Rol activo: {role}
        {userName ? ` (${userName})` : ''}
      </Text>

      {items.map((item) => (
        <Pressable key={item.label} style={styles.button} onPress={() => router.push(item.route)}>
          <Text style={styles.buttonText}>{item.label}</Text>
        </Pressable>
      ))}

      <Pressable style={styles.button} onPress={logout}>
        <Text style={styles.buttonText}>Cambiar de rol</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, gap: 16 },
  title: { fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
  button: { backgroundColor: '#2563eb', padding: 14, borderRadius: 8 },
  buttonText: { color: '#fff', textAlign: 'center', fontSize: 16 },
});
