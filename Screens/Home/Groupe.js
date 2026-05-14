// Groupe.js — gestion des groupes et forum public
// Fonctionnalités principales:
// - Lister les groupes où l'utilisateur est membre
// - Créer / renommer / supprimer / quitter des groupes
// - Forum public : messages persistés dans `forum` pour tous
// Les données proviennent de la Realtime Database Firebase.

// Groupe.js — Gestion complète des groupes et forum public
// Fonctionnalités:
// - Créer/renommer/supprimer/quitter des groupes
// - Forum public : messages publics pour tous les utilisateurs
// - Affichage des membres du groupe
// - Admin peut renommer/supprimer, autres peuvent quitter
//
// Structure Firebase:
// - groups/{groupId} : info du groupe (nom, admin, membres)
// - groups/{groupId}/chat : messages du groupe
// - forum : messages publics globaux

import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  Modal,
  Alert,
  Image,
  ImageBackground,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import firebase from "../../Config";

const database = firebase.database();
const ref_all_accounts = database.ref("allaccounts");
const ref_groups = database.ref("groups");
const ref_forum = database.ref("forum");

export default function Groupe(props) {
  const userid = props.route.params.userid;

  // ================= USERS =================
  const [users, setUsers] = useState([]);

  // ================= GROUPS =================
  const [groups, setGroups] = useState([]);

  // ================= FORUM =================
  const [forumMessage, setForumMessage] = useState("");
  const [forumMessages, setForumMessages] = useState([]);

  // ================= MODAL CREATE =================
  const [visible, setVisible] = useState(false);

  // ================= MODAL RENAME =================
  const [renameVisible, setRenameVisible] = useState(false);
  const [renameTarget, setRenameTarget] = useState(null);
  const [newGroupName, setNewGroupName] = useState("");

  // ================= CREATE GROUP =================
  const [groupName, setGroupName] = useState("");
  const [selectedUsers, setSelectedUsers] = useState([]);

  // ================= GET USERS =================
  // ÉTAPE 1: Charger tous les utilisateurs (sauf moi-même)
  // UTILISÉ: Pour permettre la sélection lors création de groupe
  useEffect(() => {
    // Écoute des comptes utilisateurs pour permettre sélection
    // lors de la création d'un groupe
    ref_all_accounts.on("value", (snapshot) => {
      let temp = [];
      snapshot.forEach((one) => {
        const user = one.val();
        if (user.Id !== userid) temp.push(user);
      });
      setUsers(temp);
    });
    return () => ref_all_accounts.off();
  }, []);

  // ================= GET GROUPS =================
  useEffect(() => {
    ref_groups.on("value", (snapshot) => {
      let temp = [];
      snapshot.forEach((one) => {
        const group = { key: one.key, ...one.val() };
        if (group.members && group.members.includes(userid)) {
          temp.push(group);
        }
      });
      setGroups(temp);
    });
    return () => ref_groups.off();
  }, []);

  // ================= GET FORUM =================
  useEffect(() => {
    ref_forum.on("value", (snapshot) => {
      let temp = [];
      snapshot.forEach((one) => {
        temp.push({ key: one.key, ...one.val() });
      });
      setForumMessages(temp);
    });
    return () => ref_forum.off();
  }, []);

  // ================= SELECT USER =================
  // ÉTAPE 2: Sélectionner/désélectionner des utilisateurs pour la création de groupe
  // DESCRIPTION: Ajoute ou retire un utilisateur du tableau selectedUsers
  // PARAMÈTRES: user = objet utilisateur à sélectionner/désélectionner
  const toggleUser = (user) => {
    const exists = selectedUsers.find((u) => u.Id === user.Id);
    if (exists) {
      setSelectedUsers(selectedUsers.filter((u) => u.Id !== user.Id));
    } else {
      setSelectedUsers([...selectedUsers, user]);
    }
  };

  // ================= CREATE GROUP =================
  // ÉTAPE 3: Créer un nouveau groupe
  // DESCRIPTION: Valide les infos (nom, membres), créé un nœud dans Firebase
  // ÉTAPES:
  //   1. Valider que le nom du groupe n'est pas vide
  //   2. Valider qu'au moins un utilisateur est sélectionné
  //   3. Créer une clé unique pour le groupe
  //   4. Enregistrer: id, groupName, admin, members (moi + sélectionnés), createdAt
  //   5. Afficher alerte succès et réinitialiser le form
  //   6. Fermer le modal
  const createGroup = () => {
    // Validation simple, puis insertion d'un nouvel objet groupe
    if (!groupName.trim()) {
      Alert.alert("Error", "Enter a group name");
      return;
    }
    if (selectedUsers.length === 0) {
      Alert.alert("Error", "Select at least one user");
      return;
    }
    const key = ref_groups.push().key;
    ref_groups.child(key).set({
      id: key,
      groupName: groupName,
      admin: userid,
      members: [userid, ...selectedUsers.map((u) => u.Id)],
      createdAt: Date.now(),
    });
    Alert.alert("Success", "Group created!");
    setGroupName("");
    setSelectedUsers([]);
    setVisible(false);
  };

  // ================= RENAME GROUP =================
  // ÉTAPE 4: Ouvrir le modal pour renommer un groupe
  // DESCRIPTION: Définit le groupe cible et le nouveau nom, affiche le modal
  // PARAMÈTRES: group = objet groupe à renommer
  const openRename = (group) => {
    setRenameTarget(group);
    setNewGroupName(group.groupName);
    setRenameVisible(true);
  };

  // ÉTAPE 4b: Effectuer le renommage
  // DESCRIPTION: Valide le nouveau nom et l'enregistre dans Firebase
  // NOTE: Seul l'admin du groupe peut renommer
  const renameGroup = () => {
    if (!newGroupName.trim()) {
      Alert.alert("Error", "Enter a name");
      return;
    }
    ref_groups.child(renameTarget.id).update({ groupName: newGroupName });
    setRenameVisible(false);
    setRenameTarget(null);
    setNewGroupName("");
  };

  // ================= DELETE GROUP =================
  // ÉTAPE 5: Supprimer un groupe (admin seulement)
  // DESCRIPTION: Affiche une alerte de confirmation, puis supprime le groupe
  // PARAMÈTRES: groupid = ID du groupe à supprimer
  // NOTE: L'admin peut supprimer le groupe (tous les membres le verront disparaître)
  const deleteGroup = (groupid) => {
    Alert.alert("Delete", "Delete this group?", [
      { text: "Cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => ref_groups.child(groupid).remove(),
      },
    ]);
  };

  // ================= LEAVE GROUP =================
  // ÉTAPE 6: Quitter un groupe
  // DESCRIPTION: Retire l'utilisateur du groupe ou le supprime si personne n'est dedans
  // PARAMÈTRES: group = objet groupe
  // ÉTAPES:
  //   1. Afficher alerte de confirmation
  //   2. Retirer mon ID du tableau members
  //   3. Si members est vide, supprimer le groupe
  //   4. Sinon, si j'étais admin, transférer admin au premier membre restant
  const leaveGroup = (group) => {
    Alert.alert("Leave", "Leave this group?", [
      { text: "Cancel" },
      {
        text: "Leave",
        style: "destructive",
        onPress: () => {
          const newMembers = group.members.filter((id) => id !== userid);
          if (newMembers.length === 0) {
            ref_groups.child(group.id).remove();
          } else {
            ref_groups.child(group.id).update({
              members: newMembers,
              admin: group.admin === userid ? newMembers[0] : group.admin,
            });
          }
        },
      },
    ]);
  };

  // ================= SEND FORUM =================
  // ÉTAPE 7: Envoyer un message au forum public
  // DESCRIPTION: Créé un message visible par TOUS les utilisateurs de l'app
  // ÉTAPES:
  //   1. Vérifier que le message n'est pas vide
  //   2. Créer une clé unique pour ce message
  //   3. Enregistrer: id, sender (mon ID), text, createdAt, time
  //   4. Réinitialiser le champ de saisie
  // NOTE: Forum = messages publics persistants pour toute l'app
  const sendForumMessage = () => {
    if (!forumMessage.trim()) return;
    const key = ref_forum.push().key;
    ref_forum.child(key).set({
      id: key,
      sender: userid,
      text: forumMessage,
      createdAt: Date.now(),
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });
    setForumMessage("");
  };

  // ================= UI =================
  return (
    <ImageBackground source={require("../../assets/bg.jpg")} style={styles.bg}>
      <SafeAreaView style={styles.container}>

        {/* ================= HEADER ================= */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Groups & Forum</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setVisible(true)}
          >
            <Ionicons name="add" size={28} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* ================= FORUM ================= */}
        <View style={styles.forumContainer}>
          <Text style={styles.sectionTitle}>Public Forum</Text>

          <FlatList
            data={forumMessages}
            keyExtractor={(item) => item.key}
            style={{ maxHeight: 200 }}
            renderItem={({ item }) => {
              const isMe = item.sender === userid;
              return (
                <View
                  style={[styles.forumBubble, isMe && styles.forumBubbleMe]}
                >
                  <Text
                    style={[styles.forumText, isMe && styles.forumTextMe]}
                  >
                    {item.text}
                  </Text>
                  <Text style={styles.forumTime}>{item.time || ""}</Text>
                </View>
              );
            }}
          />

          <View style={styles.sendRow}>
            <TextInput
              value={forumMessage}
              onChangeText={setForumMessage}
              placeholder="Write a message..."
              placeholderTextColor="#999"
              style={styles.input}
            />
            <TouchableOpacity
              style={styles.sendButton}
              onPress={sendForumMessage}
            >
              <Ionicons name="send" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* ================= GROUPS ================= */}
        <View style={styles.groupsContainer}>
          <Text style={styles.sectionTitle}>My Groups</Text>

          <FlatList
            data={groups}
            keyExtractor={(item) => item.key}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 100 }}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No groups yet</Text>
            }
            renderItem={({ item }) => {
              const isAdmin = item.admin === userid;
              return (
                <TouchableOpacity
                  style={styles.groupCard}
                  onPress={() =>
                    props.navigation.navigate("GroupChat", {
                      groupid: item.id,
                      groupName: item.groupName,
                      currentid: userid,
                    })
                  }
                >
                  <View style={styles.groupLeft}>
                    <View style={styles.groupIcon}>
                      <Ionicons name="people" size={26} color="#60A5FA" />
                    </View>
                    <View>
                      <Text style={styles.groupName}>{item.groupName}</Text>
                      <Text style={styles.memberText}>
                        {item.members.length} members
                        {isAdmin ? " · Admin" : ""}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.groupActions}>
                    {isAdmin && (
                      <TouchableOpacity
                        onPress={() => openRename(item)}
                        style={styles.groupActionBtn}
                      >
                        <Ionicons name="pencil" size={20} color="#60A5FA" />
                      </TouchableOpacity>
                    )}
                    {isAdmin && (
                      <TouchableOpacity
                        onPress={() => deleteGroup(item.id)}
                        style={styles.groupActionBtn}
                      >
                        <Ionicons name="trash" size={20} color="#EF4444" />
                      </TouchableOpacity>
                    )}
                    {!isAdmin && (
                      <TouchableOpacity
                        onPress={() => leaveGroup(item)}
                        style={styles.groupActionBtn}
                      >
                        <Ionicons
                          name="exit-outline"
                          size={22}
                          color="#F97316"
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        </View>

        {/* ================= MODAL CREATE GROUP ================= */}
        <Modal visible={visible} transparent={true} animationType="slide">
          <View style={styles.modalBg}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>Create Group</Text>

              <TextInput
                value={groupName}
                onChangeText={setGroupName}
                placeholder="Group name"
                style={styles.modalInput}
              />

              <Text style={styles.selectTitle}>Select Members</Text>

              <FlatList
                data={users}
                keyExtractor={(item) => item.Id}
                style={{ maxHeight: 250 }}
                renderItem={({ item }) => {
                  const selected = selectedUsers.find(
                    (u) => u.Id === item.Id
                  );
                  return (
                    <TouchableOpacity
                      style={[
                        styles.userCard,
                        selected && { backgroundColor: "#DBEAFE" },
                      ]}
                      onPress={() => toggleUser(item)}
                    >
                      <View style={styles.userRow}>
                        <Image
                          source={
                            item.UrlImage
                              ? { uri: item.UrlImage }
                              : require("../../assets/profil.png")
                          }
                          style={styles.avatar}
                        />
                        <Text style={styles.username}>{item.Pseudo}</Text>
                      </View>
                      {selected && (
                        <Ionicons
                          name="checkmark-circle"
                          size={24}
                          color="#60A5FA"
                        />
                      )}
                    </TouchableOpacity>
                  );
                }}
              />

              <TouchableOpacity
                style={styles.createButton}
                onPress={createGroup}
              >
                <Text style={styles.createText}>Create Group</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setVisible(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* ================= MODAL RENAME GROUP ================= */}
        <Modal
          visible={renameVisible}
          transparent={true}
          animationType="fade"
        >
          <View style={styles.modalBg}>
            <View style={[styles.modalBox, { paddingVertical: 30 }]}>
              <Text style={styles.modalTitle}>Rename Group</Text>

              <TextInput
                value={newGroupName}
                onChangeText={setNewGroupName}
                placeholder="New name"
                style={styles.modalInput}
                autoFocus
              />

              <TouchableOpacity
                style={styles.createButton}
                onPress={renameGroup}
              >
                <Text style={styles.createText}>Rename</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setRenameVisible(false);
                  setRenameTarget(null);
                }}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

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

  // ── HEADER (unified style) ──
  header: {
    backgroundColor: "#001044",
    paddingTop: 20,
    paddingBottom: 16,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  headerTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "bold",
  },

  addButton: {
    width: 45,
    height: 45,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },

  // FORUM
  forumContainer: {
    margin: 15,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 15,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#001044",
    marginBottom: 15,
  },

  forumBubble: {
    backgroundColor: "#F3F4F6",
    padding: 12,
    borderRadius: 15,
    marginBottom: 8,
    alignSelf: "flex-start",
    maxWidth: "80%",
  },

  forumBubbleMe: {
    backgroundColor: "#DBEAFE",
    alignSelf: "flex-end",
  },

  forumText: {
    color: "#374151",
    fontSize: 14,
  },

  forumTextMe: {
    color: "#001044",
  },

  forumTime: {
    color: "#9CA3AF",
    fontSize: 11,
    marginTop: 4,
    alignSelf: "flex-end",
  },

  sendRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },

  input: {
    flex: 1,
    height: 50,
    backgroundColor: "#F9FAFB",
    borderRadius: 15,
    paddingHorizontal: 15,
    color: "#001044",
  },

  sendButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#60A5FA",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },

  // GROUPS
  groupsContainer: {
    flex: 1,
    marginHorizontal: 15,
  },

  groupCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  groupLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  groupIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#EEF4FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  groupName: {
    color: "#001044",
    fontSize: 17,
    fontWeight: "700",
  },

  memberText: {
    color: "#6B7280",
    fontSize: 13,
    marginTop: 3,
  },

  groupActions: {
    flexDirection: "row",
    gap: 8,
  },

  groupActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },

  emptyText: {
    textAlign: "center",
    color: "#9CA3AF",
    fontSize: 15,
    marginTop: 20,
  },

  // MODAL
  modalBg: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },

  modalBox: {
    width: "90%",
    backgroundColor: "#fff",
    borderRadius: 25,
    padding: 20,
  },

  modalTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#001044",
    textAlign: "center",
    marginBottom: 20,
  },

  modalInput: {
    height: 50,
    backgroundColor: "#F3F4F6",
    borderRadius: 15,
    paddingHorizontal: 15,
    marginBottom: 15,
    fontSize: 15,
    color: "#001044",
  },

  selectTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#001044",
    marginBottom: 10,
  },

  userCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    borderRadius: 15,
    backgroundColor: "#F9FAFB",
    marginBottom: 10,
  },

  userRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    width: 45,
    height: 45,
    borderRadius: 22,
    marginRight: 12,
  },

  username: {
    color: "#001044",
    fontSize: 16,
    fontWeight: "600",
  },

  createButton: {
    height: 50,
    backgroundColor: "#60A5FA",
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 15,
  },

  createText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },

  cancelButton: {
    height: 50,
    justifyContent: "center",
    alignItems: "center",
  },

  cancelText: {
    color: "red",
    fontWeight: "bold",
    fontSize: 16,
  },
});