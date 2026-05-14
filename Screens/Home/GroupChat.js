// GroupChat.js — chat de groupe
// Permet à plusieurs utilisateurs de communiquer dans un groupe
// Les messages sont stockés sous `groups/{groupId}/chat` dans Firebase
// Chaque groupe a un admin qui peut renommer / supprimer

import {
  FlatList,
  Image,
  ImageBackground,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { Ionicons } from "@expo/vector-icons";

import firebase from "../../Config";

import { useEffect, useRef, useState } from "react";

const database = firebase.database();
const ref_all_accounts = database.ref("allaccounts");
const ref_groups = database.ref("groups");

export default function GroupChat(props) {

  // Paramètres passés depuis Groupe.js
  const groupid =
    props.route.params.groupid;        // ID unique du groupe

  const groupName =
    props.route.params.groupName;      // Nom du groupe pour affichage

  const currentid =
    props.route.params.currentid;      // ID de l'utilisateur connecté

  // ================= STATE =================
  // État pour stocker tous les messages du groupe (mis à jour en temps réel)
  const [messages, setMessages] =
    useState([]);

  // État pour le message en cours de saisie
  const [message, setMessage] =
    useState("");

  // État pour stocker un map des utilisateurs (Id → données)
  // pour afficher rapidement les infos de chaque expéditeur
  const [users, setUsers] =
    useState({});

  // Référence pour scroller automatiquement vers le dernier message
  const flatListRef =
    useRef(null);

  // Chemin Firebase vers le nœud des messages de ce groupe
  // Structure: groups/{groupId}/chat/{messageId}
  const ref_group_chat =
    ref_groups
      .child(groupid)
      .child("chat");

  // ================= GET USERS =================
  // ÉTAPE 1: Charger tous les utilisateurs en temps réel
  // DESCRIPTION: useEffect qui récupère les données de tous les utilisateurs
  //   pour afficher rapidement leurs infos (Nom, Pseudo, UrlImage)
  //   lors du rendu des messages
  useEffect(() => {

    // Écouter les changements dans la liste des utilisateurs
    ref_all_accounts.on(
      "value",
      (snapshot) => {

        // Créer un map { userId: userInfos }
        const map = {};

        snapshot.forEach((one) => {
          const u = one.val();
          map[u.Id] = u;
        });

        // Mettre à jour l'état avec le map
        setUsers(map);
      }
    );

    return () => {
      ref_all_accounts.off();
    };

  }, []);

  // ================= GET MESSAGES =================
  // ÉTAPE 2: Écouter les messages du groupe en temps réel
  // DESCRIPTION: useEffect qui récupère tous les messages enregistrés sous
  //   groups/{groupId}/chat et met à jour l'état chaque fois qu'un nouveau
  //   message arrive
  useEffect(() => {

    // Écouter les changements dans le nœud des messages du groupe
    ref_group_chat.on(
      "value",
      (snapshot) => {

        // Tableau pour accumuler tous les messages
        const msgs = [];

        // Itérer chaque message et l'ajouter au tableau
        snapshot.forEach((one) => {
          msgs.push({
            key: one.key,
            ...one.val(),
          });
        });

        // Mettre à jour l'état avec tous les messages
        setMessages(msgs);
      }
    );

    return () => {
      ref_group_chat.off();
    };

  }, []);

  // ================= SEND MESSAGE =================
  // ÉTAPE 3: Envoyer un message au groupe
  // DESCRIPTION: Valide le message et l'enregistre dans Firebase
  // ÉTAPES:
  //   1. Vérifier que le message n'est pas vide (trim)
  //   2. Générer une clé unique pour ce message
  //   3. Créer un objet message avec: id, idsender, message, time, createdAt
  //   4. Envoyer à Firebase sous groups/{groupId}/chat/{messageId}
  //   5. Vider le champ input
  //   6. Auto-scroller vers le dernier message
  const sendMessage = () => {

    // Vérifier que le message n'est pas vide
    if (!message.trim()) return;

    // Générer une clé unique pour ce message
    const key =
      ref_group_chat.push().key;

    // Créer l'objet message et l'envoyer à Firebase
    ref_group_chat
      .child(key)
      .set({
        id: key,
        idsender: currentid,        // ID de la personne qui envoie
        message: message,            // Contenu du message
        time: new Date().toLocaleTimeString(
          [],
          {
            hour: "2-digit",
            minute: "2-digit",
          }
        ),
        createdAt: Date.now(),      // Timestamp pour tri chronologique
      });

    // Vider le champ input
    setMessage("");

    // Scroller automatiquement vers le dernier message après un court délai
    setTimeout(() => {
      flatListRef.current
        ?.scrollToEnd({ animated: true });
    }, 200);
  };

  // ================= UI =================
  // Étape 4: Rendu principal de l'écran du chat de groupe

  return (

    <ImageBackground
      source={require("../../assets/bg.jpg")}
      style={styles.bg}
    >

      <SafeAreaView style={styles.container}>

        {/* ================= HEADER ================= */}
        {/* En-tête avec bouton retour, nom du groupe et info */}

        <View style={styles.header}>

          {/* Bouton retour */}
          <TouchableOpacity
            onPress={() =>
              props.navigation.goBack()
            }
            style={styles.backButton}
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color="#fff"
            />
          </TouchableOpacity>

          {/* Icône groupe */}
          <View style={styles.groupIconHeader}>
            <Ionicons
              name="people"
              size={22}
              color="#60A5FA"
            />
          </View>

          {/* Infos du groupe (nom, nb messages) */}
          <View style={styles.headerInfo}>

            <Text style={styles.headerTitle}>
              {groupName}
            </Text>

            <Text style={styles.headerSub}>
              {messages.length} messages
            </Text>

          </View>

        </View>

        {/* ================= MESSAGES ================= */}
        {/* Liste des messages avec scroll auto vers le dernier */}

        <FlatList
          ref={flatListRef}
          data={messages}                         // Les messages à afficher
          keyExtractor={(item) => item.key}      // Clé unique pour chaque message
          contentContainerStyle={{
            paddingHorizontal: 12,
            paddingTop: 10,
            paddingBottom: 20,
          }}
          // Auto-scroll vers le dernier message quand la taille change
          onContentSizeChange={() =>
            flatListRef.current
              ?.scrollToEnd({ animated: true })
          }
          renderItem={({ item }) => {

            // Déterminer si c'est mon message ou celui de quelqu'un d'autre
            const isMe =
              item.idsender === currentid;

            // Récupérer les infos de la personne qui a envoyé
            const sender =
              users[item.idsender];

            return (

              <View
                style={[
                  styles.msgWrapper,
                  isMe
                    ? styles.msgRight       // Aligner à droite si c'est moi
                    : styles.msgLeft,       // Aligner à gauche sinon
                ]}
              >

                {/* Avatar — afficher seulement pour les messages reçus */}

                {!isMe && (

                  <Image
                    source={
                      sender?.UrlImage
                        ? { uri: sender.UrlImage }
                        : require("../../assets/profil.png")
                    }
                    style={styles.msgAvatar}
                  />

                )}

                <View
                  style={[
                    styles.bubble,
                    isMe
                      ? styles.bubbleMe       // Couleur différente pour mes messages
                      : styles.bubbleOther,   // Couleur pour les reçus
                  ]}
                >

                  {/* Nom du sender — afficher seulement pour les messages reçus */}

                  {!isMe && (

                    <Text style={styles.senderName}>
                      {sender?.Pseudo || "Unknown"}
                    </Text>

                  )}

                  {/* Contenu du message */}
                  <Text
                    style={[
                      styles.msgText,
                      isMe && styles.msgTextMe,
                    ]}
                  >
                    {item.message}
                  </Text>

                  {/* Heure d'envoi */}
                  <Text style={styles.timeText}>
                    {item.time}
                  </Text>

                </View>

              </View>

            );
          }}
        />

        {/* ================= INPUT BAR ================= */}
        {/* Champ de saisie + bouton d'envoi */}

        <View style={styles.inputBar}>

          {/* Champ texte multi-ligne */}
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Message..."
            placeholderTextColor="#9CA3AF"
            style={styles.textInput}
            multiline
          />

          {/* Bouton d'envoi */}
          <TouchableOpacity
            style={styles.sendButton}
            onPress={sendMessage}
          >
            <Ionicons
              name="send"
              size={20}
              color="#fff"
            />
          </TouchableOpacity>

        </View>

      </SafeAreaView>

    </ImageBackground>

  );
}

// ================= STYLES =================

const styles = StyleSheet.create({

  bg: {
    flex: 1,
  },

  container: {
    flex: 1,
    backgroundColor: "transparent",
  },

  // HEADER

  header: {
    height: 70,
    backgroundColor: "#001044",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },

  backButton: {
    width: 38,
    height: 38,
    justifyContent: "center",
    alignItems: "center",
  },

  groupIconHeader: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#EEF4FF",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 6,
  },

  headerInfo: {
    marginLeft: 12,
    flex: 1,
  },

  headerTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },

  headerSub: {
    color: "#93C5FD",
    fontSize: 12,
    marginTop: 1,
  },

  // MESSAGES

  msgWrapper: {
    flexDirection: "row",
    marginBottom: 10,
    maxWidth: "80%",
  },

  msgRight: {
    alignSelf: "flex-end",
    flexDirection: "row-reverse",
  },

  msgLeft: {
    alignSelf: "flex-start",
  },

  msgAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
    alignSelf: "flex-end",
  },

  bubble: {
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: "100%",
  },

  bubbleMe: {
    backgroundColor: "#DBEAFE",
    borderBottomRightRadius: 4,
  },

  bubbleOther: {
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: 4,
  },

  senderName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#60A5FA",
    marginBottom: 3,
  },

  msgText: {
    fontSize: 15,
    color: "#374151",
  },

  msgTextMe: {
    color: "#001044",
  },

  timeText: {
    fontSize: 10,
    color: "#9CA3AF",
    marginTop: 4,
    alignSelf: "flex-end",
  },

  // INPUT BAR

  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    elevation: 10,
    shadowColor: "#001044",
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },

  textInput: {
    flex: 1,
    backgroundColor: "#EEF4FF",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    color: "#001044",
    maxHeight: 100,
    marginRight: 10,
  },

  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#60A5FA",
    justifyContent: "center",
    alignItems: "center",
  },

});