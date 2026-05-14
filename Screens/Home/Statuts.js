import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

export default function Statuts(props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Statuts</Text>

      <Text style={styles.info}>
        Ici vous pouvez afficher ou gérer vos statuts.
      </Text>

      <TouchableOpacity
        style={styles.btn}
        onPress={() => {
      
          props.navigation.replace('Auth');
        }}
      >
        <Text style={styles.btnText}>Retour</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { fontSize: 28, fontWeight: '700', color: '#001044', marginBottom: 12 },
  info: { fontSize: 16, color: '#444', textAlign: 'center', marginBottom: 24 },
  btn: { backgroundColor: '#001044', paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12 },
  btnText: { color: 'white', fontWeight: '600' },
});
