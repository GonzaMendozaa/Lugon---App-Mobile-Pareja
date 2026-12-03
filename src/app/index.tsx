import { StyleSheet, Text, View } from 'react-native';

/** Pantalla neutra de la Fase 0: confirma que el deploy funciona. */
export default function Index() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Luzalo</Text>
      <Text style={styles.subtitle}>En construcción</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f7f6f3', gap: 8 },
  title: { fontSize: 40, color: '#2f3437' },
  subtitle: { fontSize: 15, color: '#787774' },
});
