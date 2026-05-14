// ListAccount.js — écran principal des contacts
// Ce composant liste les utilisateurs disponibles (hors vous-même),
// permet la recherche, et fournit des actions rapides : appeler,
// envoyer un SMS, email, ou démarrer un chat. Les données sont
// lues depuis la Realtime Database Firebase (nœud `allaccounts`).

import {
  FlatList,
  Image,
  ImageBackground,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Modal,
  TextInput,
  Linking,
  Platform,
  Button,
} from "react-native";
import firebase from "../../Config";
import { useEffect, useState } from "react";

const database = firebase.database();
const ref_all_accounts = database.ref("allaccounts");

const PALETTE = {
  primary: "#001044",
  accent: "#60A5FA",
  lightBg: "#EEF4FF",
  bubbleSent: "#DBEAFE",
  bubbleReceived: "#FFFFFF",
};

export default function ListAccount(props) {
  const userid = props.route.params.userid;
  const [data, setData] = useState([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  // ========================================
  // ÉTAPE 1: Charger les utilisateurs en temps réel
  // DESCRIPTION: Hook useEffect qui écoute la DB Firebase
  //   - Récupère tous les utilisateurs du nœud "allaccounts"
  //   - Filtre l'utilisateur courant (ne pas l'afficher lui-même)
  //   - Stocke dans state "data"
  //   - Détache l'écouteur au démontage du composant
  // ========================================
  useEffect(() => {
    // Écoute en temps réel des comptes utilisateurs
    // On filtre l'utilisateur courant pour ne pas l'afficher
    ref_all_accounts.on("value", (snapshot) => {
      const d = [];
      snapshot.forEach((acc) => {
        const val = acc.val();
        if (val.Id !== userid) d.push(val);
      });
      setData(d);
    });
    return () => ref_all_accounts.off();
  }, []);

  const filteredData = data.filter((u) =>
    u.Pseudo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.Nom?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // ========================================
  // ÉTAPE 2: Ouvrir le modal du profil de l'utilisateur
  // DESCRIPTION: Affiche les infos de l'utilisateur sélectionné et les options d'action
  // PARAMÈTRES: item = objet utilisateur {Id, Nom, Pseudo, Email, Numero, UrlImage}
  // ========================================
  const openModal = (item) => {
    setSelectedUser(item);
    setIsModalVisible(true);
  };

  // ========================================
  // ÉTAPE 3: Appeler via Linking
  // DESCRIPTION: Ouvre l'app téléphone avec le numéro fourni
  // PARAMÈTRES: numero = numéro de téléphone
  // EXEMPLE: handleCall("21612345678")
  // ========================================
  const handleCall = (numero) => {
    // Ouvre l'application téléphone avec le numéro fourni
    Linking.openURL(`tel:${numero}`);
  };

  // ========================================
  // ÉTAPE 4: Envoyer SMS via Linking
  // DESCRIPTION: Ouvre l'app SMS avec le numéro fourni
  // PARAMÈTRES: numero = numéro de téléphone
  // EXEMPLE: handleSMS("21612345678")
  // ========================================
  const handleSMS = (numero) => {
    // Ouvre l'application SMS
    Linking.openURL(`sms:${numero}`);
  };

  // ========================================
  // ÉTAPE 5: Envoyer email via Linking
  // DESCRIPTION: Ouvre le client mail avec l'email fourni
  // PARAMÈTRES: email = adresse email
  // EXEMPLE: handleEmail("user@email.com")
  // ========================================
  const handleEmail = (email) => {
    // Ouvre le client mail par défaut
    Linking.openURL(`mailto:${email}`);
  };

  return (
    <ImageBackground style={styles.container} source={require("../../assets/bg.jpg")}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Contacts</Text>
        <Text style={styles.headerCount}>{filteredData.length} users</Text>
      </View>

      {/* Search bar */}
      <View style={styles.searchContainer}>
        <Image source={require("../../assets/magnifying-glass.png")} style={styles.searchIcon} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search for a user..."
          placeholderTextColor="#999"
          style={styles.searchInput}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <Text style={{ color: "#999", fontSize: 18, marginRight: 10 }}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={filteredData}
        keyExtractor={(item, i) => item.Id || i.toString()}
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 20 }}
        renderItem={({ item }) => (
          <View style={styles.userCard}>
            <TouchableOpacity onPress={() => openModal(item)} style={styles.avatarWrapper}>
              <Image
                style={styles.avatar}
                source={item.UrlImage ? { uri: item.UrlImage } : require("../../assets/profil.png")}
              />
              <View style={styles.onlineDot} />
            </TouchableOpacity>

            <View style={styles.userInfo}>
              <Text style={styles.pseudoText}>{item.Pseudo || "—"}</Text>
              <Text style={styles.nomText}>{item.Nom}</Text>
            </View>

            <View style={styles.actions}>
              {/* Call button */}
              <TouchableOpacity
                onPress={() => handleCall(item.Numero)}
                style={styles.callBtn}
              >
                <Image source={require("../../assets/phone-call.png")} style={styles.actionIcon} />
              </TouchableOpacity>

              {/* Chat button */}
              <TouchableOpacity
                onPress={() =>
                  props.navigation.navigate("Chat", {
                    currentid: userid,
                    secondid: item.Id,
                  })
                }
                style={styles.chatBtn}
              >
                <Image source={require("../../assets/sendmsg.png")} style={styles.actionIcon} />
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No users found</Text>
          </View>
        }
      />

      {/* Profile Modal */}
      {selectedUser && (
        <Modal
          visible={isModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setIsModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              {/* Avatar */}
              <Image
                source={
                  selectedUser.UrlImage
                    ? { uri: selectedUser.UrlImage }
                    : require("../../assets/profil.png")
                }
                style={styles.modalAvatar}
              />

              <Text style={styles.modalName}>{selectedUser.Nom}</Text>
              <Text style={styles.modalPseudo}>@{selectedUser.Pseudo}</Text>

              {/* Info row */}
              <View style={styles.infoRow}>
                <Image source={require("../../assets/phone-call.png")} style={styles.infoIcon} />
                <Text style={styles.infoText}>{selectedUser.Numero}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoIconText}>✉️</Text>
                <Text style={styles.infoText}>{selectedUser.Email}</Text>
              </View>

              {/* Action buttons */}
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalActionBtn, { backgroundColor: PALETTE.accent }]}
                  onPress={() => { handleCall(selectedUser.Numero); setIsModalVisible(false); }}
                >
                  <Image source={require("../../assets/phone-call.png")} style={styles.modalBtnIcon} />
                  <Text style={styles.modalBtnText}>Appeler</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalActionBtn, { backgroundColor: "#25D366" }]}
                  onPress={() => { handleSMS(selectedUser.Numero); setIsModalVisible(false); }}
                >
                  <Text style={styles.modalBtnIcon}>💬</Text>
                  <Text style={styles.modalBtnText}>SMS</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalActionBtn, { backgroundColor: "#EA4335" }]}
                  onPress={() => { handleEmail(selectedUser.Email); setIsModalVisible(false); }}
                >
                  <Text style={styles.modalBtnIcon}>✉️</Text>
                  <Text style={styles.modalBtnText}>Email</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalActionBtn, { backgroundColor: PALETTE.primary }]}
                  onPress={() => {
                    setIsModalVisible(false);
                    props.navigation.navigate("Chat", { currentid: userid, secondid: selectedUser.Id });
                  }}
                >
                  <Image source={require("../../assets/sendmsg.png")} style={styles.modalBtnIcon} />
                  <Text style={styles.modalBtnText}>Chat</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity onPress={() => setIsModalVisible(false)} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>Fermer</Text>
              </TouchableOpacity>

                <View style={{ marginTop: 8, width: '100%' }}>
                  <Button
                    title="Appeler"
                    onPress={() => { handleCall(selectedUser.Numero); setIsModalVisible(false); }}
                    color={PALETTE.accent}
                  />
                </View>
            </View>
          </View>
        </Modal>
      )}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    backgroundColor: PALETTE.primary,
    paddingTop: 50, paddingBottom: 16, paddingHorizontal: 20,
  },
  headerTitle: { color: "white", fontSize: 24, fontWeight: "bold" },
  headerCount: { color: PALETTE.accent, fontSize: 13, marginTop: 2 },
  searchContainer: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "white", margin: 12, borderRadius: 16,
    paddingHorizontal: 12, elevation: 3,
    shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 6,
  },
  searchIcon: { width: 18, height: 18, tintColor: "#aaa", marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 15, color: "#222" },
  userCard: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "white", borderRadius: 16, padding: 12,
    marginBottom: 10, elevation: 2,
    shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 4,
  },
  avatarWrapper: { position: "relative" },
  avatar: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: PALETTE.accent },
  onlineDot: {
    position: "absolute", bottom: 2, right: 2,
    width: 12, height: 12, borderRadius: 6,
    backgroundColor: "#22c55e", borderWidth: 2, borderColor: "white",
  },
  userInfo: { flex: 1, marginLeft: 12 },
  pseudoText: { fontSize: 15, fontWeight: "bold", color: PALETTE.primary },
  nomText: { fontSize: 13, color: "#888", marginTop: 1 },
  actions: { flexDirection: "row", gap: 8 },
  callBtn: {
    backgroundColor: PALETTE.accent, borderRadius: 12,
    padding: 10, justifyContent: "center", alignItems: "center",
  },
  chatBtn: {
    backgroundColor: PALETTE.primary, borderRadius: 12,
    padding: 10, justifyContent: "center", alignItems: "center",
  },
  actionIcon: { width: 20, height: 20, tintColor: "white" },
  emptyState: { alignItems: "center", marginTop: 60 },
  emptyText: { color: "#aaa", fontSize: 16 },
  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: "rgba(0,16,68,0.6)",
    justifyContent: "center", alignItems: "center",
  },
  modalCard: {
    backgroundColor: "white", borderRadius: 24,
    padding: 24, width: "85%", alignItems: "center",
    elevation: 10,
  },
  modalAvatar: {
    width: 110, height: 110, borderRadius: 55,
    borderWidth: 3, borderColor: PALETTE.accent,
    marginBottom: 12,
  },
  modalName: { fontSize: 20, fontWeight: "bold", color: PALETTE.primary },
  modalPseudo: { fontSize: 14, color: PALETTE.accent, marginTop: 2, marginBottom: 12 },
  infoRow: { flexDirection: "row", alignItems: "center", marginVertical: 4, width: "100%" },
  infoIcon: { width: 16, height: 16, tintColor: "#666", marginRight: 8 },
  infoIconText: { fontSize: 14, marginRight: 8 },
  infoText: { fontSize: 13, color: "#555" },
  modalActions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 16, justifyContent: "center" },
  modalActionBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12,
  },
  modalBtnIcon: { width: 18, height: 18, tintColor: "white", fontSize: 16 },
  modalBtnText: { color: "white", fontWeight: "600", fontSize: 14 },
  closeBtn: {
    marginTop: 16, backgroundColor: PALETTE.lightBg,
    paddingVertical: 10, paddingHorizontal: 32, borderRadius: 12,
  },
  closeBtnText: { color: PALETTE.primary, fontWeight: "bold" },
});