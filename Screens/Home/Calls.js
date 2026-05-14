// Calls.js — historique d'appels
// Affiche l'historique d'appels (entrants, sortants, manqués)
// Permet d'appeler/rappeler directement et de supprimer des entrées
// Les données sont enregistrées dans Firebase Realtime Database (node: calls)

import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Linking,
  ImageBackground,
  Alert,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { Ionicons } from "@expo/vector-icons";

import firebase from "../../Config";

// Référence à la base de données Firebase
const database = firebase.database();
// Nœud contenant tous les utilisateurs enregistrés
const ref_all_accounts = database.ref("allaccounts");
// Nœud contenant l'historique de tous les appels
const ref_calls = database.ref("calls");

// Palette de couleurs unifiée pour l'app
const PALETTE = {
  primary: "#001044",
  accent: "#60A5FA",
  lightBg: "#EEF4FF",
  bubbleSent: "#DBEAFE",
};

export default function Calls(props) {

  // Récupérer l'ID de l'utilisateur actuel depuis les paramètres de route
  const userid =
    props.route.params.userid;

  // État pour stocker l'historique des appels de cet utilisateur
  // Sera trié par date (plus récent en premier)
  const [callLogs, setCallLogs] =
    useState([]);

  // État pour stocker un map des utilisateurs (Id → données)
  // Cela permet de chercher rapidement les informations d'un utilisateur
  const [users, setUsers] =
    useState({});

  // ================= GET USERS MAP =================
  // Étape 1: Charger tous les utilisateurs et les stocker dans un map
  // pour accès rapide par ID lors de l'affichage des appels

  useEffect(() => {

    // Écouter en temps réel les mises à jour des utilisateurs
    ref_all_accounts.on(
      "value",
      (snapshot) => {

        // Créer un dictionnaire { userId: userData }
        const map = {};

        // Itérer sur chaque utilisateur et l'ajouter au map avec son ID comme clé
        snapshot.forEach((one) => {
          const u = one.val();
          map[u.Id] = u;
        });

        // Mettre à jour l'état avec le map complet
        setUsers(map);
      }
    );

    // Nettoyage : détacher l'écouteur lors du démontage
    return () => ref_all_accounts.off();

  }, []);

  // ================= GET CALL LOGS =================
  // Étape 2: Charger l'historique d'appels pertinents pour cet utilisateur
  // (appels où il est appelant OU destinataire). Trier par date décroissante.

  useEffect(() => {

    // Écouter les changements dans la collection des appels
    ref_calls.on(
      "value",
      (snapshot) => {

        // Tableau pour accumuler les appels filtrés
        const logs = [];

        // Parcourir tous les appels enregistrés dans la base
        snapshot.forEach((one) => {

          // Construire un objet appel avec sa clé Firebase et ses données
          const call = {
            key: one.key,
            ...one.val(),
          };

          // Filtrer : inclure seulement si c'est MON appel sortant ou si j'ai reçu
          if (
            call.callerId === userid ||
            call.receiverId === userid
          ) {
            logs.push(call);
          }
        });

        // Trier par timestamp décroissant (plus récent d'abord)
        logs.sort(
          (a, b) => b.timestamp - a.timestamp
        );

        // Mise à jour de l'état avec la liste triée
        setCallLogs(logs);
      }
    );

    // Détacher l'écouteur au démontage du composant
    return () => ref_calls.off();

  }, []);

  // ================= LOG A CALL =================
  // Étape 3: Enregistrer un nouvel appel dans l'historique de la DB

  const logCall = (receiverId, type) => {

    // Générer une clé unique pour cet appel (Firebase crée automatiquement)
    const key = ref_calls.push().key;

    // Créer un nouvel enregistrement d'appel dans la base de données
    ref_calls.child(key).set({
      id: key,
      callerId: userid,       // Mon ID (l'appelant)
      receiverId,             // ID du destinataire
      type,                   // Type: "audio" ou "video"
      status: "outgoing",     // Toujours sortant depuis cette fonction
      timestamp: Date.now(),  // Timestamp pour trier chronologiquement
      time: new Date().toLocaleString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "short",
      }),
    });
  };

  // ================= MAKE CALL =================
  // Étape 4: Afficher une alerte de confirmation, puis appeler

  const makeCall = (user, type) => {

    // Afficher une alerte de confirmation avec le nom de l'utilisateur
    Alert.alert(
      type === "audio" ? "Audio Call" : "Video Call",
      `Call ${user.Pseudo}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Call",
          onPress: () => {
            // Enregistrer l'appel dans l'historique Firebase
            logCall(user.Id, type);
            // Ouvrir l'app téléphone native avec le numéro
            // Cela va fermer l'app et ouvrir le téléphone
            Linking.openURL(`tel:${user.Numero}`);
          },
        },
      ]
    );
  };

  // ================= DELETE LOG =================
  // Étape 5: Supprimer un enregistrement d'appel après confirmation

  const deleteLog = (key) => {

    // Afficher une alerte de confirmation destructive
    Alert.alert(
      "Delete",
      "Remove this call from history?",
      [
        { text: "Cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            // Supprimer le nœud de la base de données (Firebase le supprime définitivement)
            ref_calls.child(key).remove(),
        },
      ]
    );
  };

  // ================= HELPERS =================
  // Fonctions utilitaires pour affichage des appels

  // Récupérer l'ID de l'autre personne impliquée dans l'appel
  const getOtherUserId = (call) =>
    call.callerId === userid
      ? call.receiverId           // C'était mon appel, l'autre est le destinataire
      : call.callerId;            // Je l'ai reçu, l'autre est l'appelant

  // Déterminer l'icône et couleur selon le type d'appel
  const getStatusIcon = (call) => {
    if (call.callerId === userid) {
      // Appel SORTANT : flèche vers le haut en bleu
      return {
        name: "arrow-up-circle",
        color: PALETTE.accent,
      };
    }
    if (call.status === "missed") {
      // Appel MANQUÉ : flèche vers le bas en rouge
      return {
        name: "arrow-down-circle",
        color: "#EF4444",
      };
    }
    // Appel REÇU/RÉUSSI : flèche vers le bas en vert
    return {
      name: "arrow-down-circle",
      color: "#22C55E",
    };
  };

  // Retourner le libellé du statut de l'appel (pour affichage)
  const getStatusLabel = (call) => {
    if (call.callerId === userid) return "Outgoing";
    if (call.status === "missed") return "Missed";
    return "Incoming";
  };

  // ================= UI =================

  return (
    <ImageBackground
      source={require("../../assets/bg.jpg")}
      style={styles.container}
    >

    <SafeAreaView style={styles.container}>

      {/* ================= HEADER — same as ListAccount ================= */}

      <View style={styles.header}>

        <Text style={styles.headerTitle}>
          Calls
        </Text>

        <Text style={styles.headerCount}>
          {callLogs.length} calls
        </Text>

      </View>

      {/* ================= CALL LOGS ================= */}

      <FlatList
        data={callLogs}
        keyExtractor={(item) => item.key}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 100,
          paddingTop: 10,
          paddingHorizontal: 15,
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons
              name="call-outline"
              size={64}
              color="#D1D5DB"
            />
            <Text style={styles.emptyTitle}>
              No calls yet
            </Text>
            <Text style={styles.emptySubtitle}>
              Your call history will appear here
            </Text>
          </View>
        }
        renderItem={({ item }) => {

          const otherId =
            getOtherUserId(item);

          const otherUser =
            users[otherId];

          const statusIcon =
            getStatusIcon(item);

          if (!otherUser) return null;

          return (

            <TouchableOpacity
              style={styles.callCard}
              onLongPress={() =>
                deleteLog(item.key)
              }
            >

              {/* AVATAR */}

              <Image
                source={
                  otherUser.UrlImage
                    ? { uri: otherUser.UrlImage }
                    : require("../../assets/profil.png")
                }
                style={styles.avatar}
              />

              {/* INFO */}

              <View style={styles.callInfo}>

                <Text style={styles.callName}>
                  {otherUser.Pseudo}
                </Text>

                <View style={styles.callMeta}>

                  <Ionicons
                    name={statusIcon.name}
                    size={15}
                    color={statusIcon.color}
                    style={{ marginRight: 4 }}
                  />

                  <Text
                    style={[
                      styles.callStatus,
                      { color: statusIcon.color },
                    ]}
                  >
                    {getStatusLabel(item)}
                  </Text>

                  <Text style={styles.callDot}>
                    ·
                  </Text>

                  <Ionicons
                    name={
                      item.type === "video"
                        ? "videocam-outline"
                        : "call-outline"
                    }
                    size={13}
                    color="#9CA3AF"
                  />

                  <Text style={styles.callTime}>
                    {"  "}{item.time}
                  </Text>

                </View>

              </View>

              {/* CALL BACK BUTTONS */}

              <View style={styles.callButtons}>

                <TouchableOpacity
                  style={styles.callBtn}
                  onPress={() =>
                    makeCall(otherUser, "audio")
                  }
                >
                  <Ionicons
                    name="call"
                    size={20}
                    color={PALETTE.primary}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.callBtn,
                    { backgroundColor: PALETTE.primary },
                  ]}
                  onPress={() =>
                    makeCall(otherUser, "video")
                  }
                >
                  <Ionicons
                    name="videocam"
                    size={20}
                    color="#fff"
                  />
                </TouchableOpacity>

              </View>

            </TouchableOpacity>
          );
        }}
      />

    </SafeAreaView>
    </ImageBackground>
  );
}

// ================= STYLES =================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: "#EEF4FF",
  },

  // HEADER — identical to ListAccount

  header: {
    backgroundColor: "#001044",
    paddingTop: 20,
    paddingBottom: 16,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },

  headerTitle: {
    color: "white",
    fontSize: 24,
    fontWeight: "bold",
  },

  headerCount: {
    color: "#60A5FA",
    fontSize: 13,
    marginTop: 2,
  },

  // EMPTY STATE

  emptyState: {
    alignItems: "center",
    marginTop: 80,
    gap: 10,
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#374151",
    marginTop: 10,
  },

  emptySubtitle: {
    fontSize: 14,
    color: "#9CA3AF",
    textAlign: "center",
    paddingHorizontal: 40,
  },

  // CALL CARD

  callCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    marginBottom: 10,
    borderRadius: 22,
    padding: 14,
    elevation: 2,
    shadowColor: "#001044",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },

  avatar: {
    width: 55,
    height: 55,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: "#DBEAFE",
  },

  callInfo: {
    flex: 1,
    marginLeft: 14,
  },

  callName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#001044",
    marginBottom: 4,
  },

  callMeta: {
    flexDirection: "row",
    alignItems: "center",
  },

  callStatus: {
    fontSize: 13,
    fontWeight: "600",
  },

  callDot: {
    color: "#D1D5DB",
    marginHorizontal: 5,
    fontSize: 16,
  },

  callTime: {
    fontSize: 12,
    color: "#9CA3AF",
  },

  callButtons: {
    flexDirection: "row",
    gap: 8,
  },

  callBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#DBEAFE",
    justifyContent: "center",
    alignItems: "center",
  },

});