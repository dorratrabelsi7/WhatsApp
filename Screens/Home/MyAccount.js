// MyAccount.js — Gestion du profil utilisateur
// Permet de voir et éditer son profil : nom, pseudo, email, phone, photo
// Historique des photos : enregistrement des 10 dernières photos
// Actions: logout, supprimer compte
// Photo stockée en base64 dans la base de données

import { StatusBar } from "expo-status-bar";
import { useState, useEffect, useRef } from "react";
import * as ImagePicker from "expo-image-picker";

import {
  Image,
  ImageBackground,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  View,
  FlatList,
  Modal,
  ActivityIndicator,
} from "react-native";

import firebase from "../../Config";

const database = firebase.database();

const ref_all_accounts =
  database.ref("allaccounts");

const PALETTE = {
  primary: "#001044",
  accent: "#60A5FA",
  lightBg: "#EEF4FF",
};

// ================= BASE64 =================

const uriToBase64 = (uri) =>
  new Promise((resolve, reject) => {

    fetch(uri)
      .then((res) => res.blob())
      .then((blob) => {

        const reader =
          new FileReader();

        reader.onloadend =
          () => {

            resolve(
              reader.result
            );

          };

        reader.onerror =
          reject;

        reader.readAsDataURL(
          blob
        );

      })
      .catch(reject);

  });

export default function MyAccount(
  props
) {

  const userid =
    props.route.params.userid;

  const var_my_account =
    ref_all_accounts.child(
      userid
    );

  // ================= STATES =================

  const [Nom, setNom] =
    useState("");

  const [Pseudo, setPseudo] =
    useState("");

  const [Email, setEmail] =
    useState("");

  const [Numero, setNumero] =
    useState("");

  const [UrlImage,
    setUrlImage] =
    useState("");

  const [isEditing,
    setIsEditing] =
    useState(false);

  const [isSavingState,
    setIsSavingState] =
    useState(false);

  const [photosHistory,
    setPhotosHistory] =
    useState([]);

  const [showHistoryModal,
    setShowHistoryModal] =
    useState(false);

  const isSaving =
    useRef(false);

  // ================= LOAD ACCOUNT =================
  // ÉTAPE 1: Charger les données du profil au montage
  // DESCRIPTION: useEffect qui écoute les modifications du profil en temps réel
  //   - Évite les conflits pendant la sauvegarde (isSaving.current)
  //   - Charge tous les champs (Nom, Pseudo, Email, Numero, UrlImage)
  //   - Gère PhotosHistory (peut être array ou object Firebase)
  useEffect(() => {

    var_my_account.on(
      "value",
      (snapshot) => {

        if (
          isSaving.current
        ) return;

        const data =
          snapshot.val();

        if (data) {

          setNom(
            data.Nom || ""
          );

          setPseudo(
            data.Pseudo || ""
          );

          setEmail(
            data.Email || ""
          );

          setNumero(
            data.Numero || ""
          );

          setUrlImage(
            data.UrlImage || ""
          );

          if (
            data.PhotosHistory
          ) {

            setPhotosHistory(

              Array.isArray(
                data.PhotosHistory
              )

                ? data.PhotosHistory

                : Object.values(
                    data.PhotosHistory
                  )

            );

          } else {

            setPhotosHistory(
              []
            );

          }
        }
      }
    );

    return () => {

      var_my_account.off();

    };

  }, []);

  // ================= CAMERA =================
  // ÉTAPE 2: Prendre une photo de profil avec la caméra
  // DESCRIPTION: Ouvre l'app caméra, prend une photo (aspect 1:1), la stocke dans UrlImage
  // NOTE: La photo n'est PAS encore envoyée à Firebase (attendre click "Save")
  const pickFromCamera =
    async () => {

      const { granted } =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!granted) {

        Alert.alert(
          "Permission denied",
          "Camera access required."
        );

        return;
      }

      const result =
        await ImagePicker.launchCameraAsync({

          mediaTypes: ["images"],

          allowsEditing: true,

          aspect: [1, 1],

          quality: 0.5,
        });

      if (
        !result.canceled
      ) {

        setUrlImage(
          result.assets[0].uri
        );

      }
    };

  // ================= GALLERY =================
  // ÉTAPE 3: Sélectionner une photo de profil depuis la galerie
  // DESCRIPTION: Ouvre la galerie, sélectionne une photo (aspect 1:1), la stocke dans UrlImage
  // NOTE: La photo n'est PAS encore envoyée à Firebase (attendre click "Save")
  const pickFromGallery =
    async () => {

      const { granted } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!granted) {

        Alert.alert(
          "Permission denied",
          "Gallery access required."
        );

        return;
      }

      const result =
        await ImagePicker.launchImageLibraryAsync({

          mediaTypes: ["images"],

          allowsEditing: true,

          aspect: [1, 1],

          quality: 0.5,
        });

      if (
        !result.canceled
      ) {

        setUrlImage(
          result.assets[0].uri
        );

      }
    };

  // ================= IMAGE MENU =================
  // ÉTAPE 4: Afficher le menu des options de photo
  // DESCRIPTION: Alerte avec 4 options: Caméra, Galerie, Historique, Annuler
  // UTILISÉ: Quand l'utilisateur clique sur l'avatar pour changer la photo
  const openImageMenu =
    () => {

      Alert.alert(
        "Profile Photo",
        "Choose option",
        [

          {
            text: "Camera",

            onPress:
              pickFromCamera,
          },

          {
            text: "Gallery",

            onPress:
              pickFromGallery,
          },

          {
            text: "History",

            onPress: () => {

              setShowHistoryModal(
                true
              );

            },
          },

          {
            text: "Cancel",

            style: "cancel",
          },
        ]
      );
    };

  // ================= SAVE PROFILE =================
  // ÉTAPE 5: Valider et enregistrer le profil
  // DESCRIPTION: Envoie tous les champs édités à Firebase
  // ÉTAPES:
  //   1. Valider que Nom, Pseudo, Numero ne sont pas vides
  //   2. Marquer comme "saving" (éviter conflits)
  //   3. Si image est une URI locale, la convertir en base64
  //   4. Ajouter la photo à PhotosHistory (max 10)
  //   5. Envoyer le profil complet à Firebase
  //   6. Quitter le mode édition
  //   7. Afficher alerte succès
  const handleSaveProfile =
    async () => {

      if (
        !Nom.trim() ||
        !Pseudo.trim() ||
        !Numero.trim()
      ) {

        Alert.alert(
          "Error",
          "Fill all fields."
        );

        return;
      }

      try {

        isSaving.current =
          true;

        setIsSavingState(
          true
        );

        let finalImage =
          UrlImage;

        const isLocalUri =

          UrlImage &&

          !UrlImage.startsWith(
            "data:"
          ) &&

          !UrlImage.startsWith(
            "http"
          );

        if (isLocalUri) {

          finalImage =
            await uriToBase64(
              UrlImage
            );

        }

        let updatedHistory =
          [...photosHistory];

        if (
          finalImage &&

          !updatedHistory.includes(
            finalImage
          )
        ) {

          updatedHistory.unshift(
            finalImage
          );

          if (
            updatedHistory.length >
            10
          ) {

            updatedHistory =
              updatedHistory.slice(
                0,
                10
              );

          }
        }

        await var_my_account.set({

          Id: userid,

          Nom:
            Nom.trim(),

          Pseudo:
            Pseudo.trim(),

          Email,

          Numero:
            Numero.trim(),

          UrlImage:
            finalImage,

          PhotosHistory:
            updatedHistory,
        });

        setUrlImage(
          finalImage
        );

        setPhotosHistory(
          updatedHistory
        );

        setIsEditing(
          false
        );

        Alert.alert(
          "Success",
          "Profile updated."
        );

      } catch (error) {

        console.log(error);

        Alert.alert(
          "Error",
          error.message
        );

      } finally {

        isSaving.current =
          false;

        setIsSavingState(
          false
        );
      }
    };

  // ================= LOGOUT =================
  // ÉTAPE 6: Se déconnecter
  // DESCRIPTION: Alerte de confirmation, puis firebase.auth().signOut()
  // RÉSULTAT: Redirection vers l'écran Auth (login)
  const handleLogout =
    () => {

      Alert.alert(
        "Logout",
        "Are you sure ?",
        [

          {
            text: "Cancel",

            style: "cancel",
          },

          {
            text: "Logout",

            onPress: () => {

              firebase
                .auth()
                .signOut()
                .then(() => {

                  props.navigation.replace(
                    "Auth"
                  );

                });

            },
          },
        ]
      );
    };

  // ================= DELETE ACCOUNT =================
  // ÉTAPE 7: Supprimer le compte complètement
  // DESCRIPTION: Alerte irréversible, puis suppression totale
  // ACTIONS:
  //   1. Supprimer le profil de la DB (var_my_account.remove())
  //   2. Supprimer le compte Firebase Auth (user.delete())
  //   3. Redirection vers Auth
  // WARNING: Cette action est IRRÉVERSIBLE - toutes les données sont perdues
  const handleDeleteAccount =
    () => {

      Alert.alert(
        "Delete Account",
        "This action is irreversible.",
        [

          {
            text: "Cancel",

            style: "cancel",
          },

          {
            text: "Delete",

            style:
              "destructive",

            onPress:
              async () => {

                try {

                  await var_my_account.remove();

                  const user =
                    firebase
                      .auth()
                      .currentUser;

                  if (user) {

                    await user.delete();

                  }

                  props.navigation.replace(
                    "Auth"
                  );

                } catch (
                  error
                ) {

                  Alert.alert(
                    "Error",
                    error.message
                  );

                }
              },
          },
        ]
      );
    };

  // ================= UI =================

  return (

    <ImageBackground
      source={require("../../assets/bg.jpg")}
      style={styles.container}
    >

      <StatusBar style="light" />

      {/* HEADER */}

      <View style={styles.header}>

        <View>

          <Text style={styles.headerTitle}>
            My Account
          </Text>

          <Text style={styles.headerSub}>
            @{Pseudo}
          </Text>

        </View>

        {!isEditing && (

          <TouchableOpacity
            style={
              styles.editHeaderBtn
            }
            onPress={() => {

              setIsEditing(
                true
              );

            }}
          >

            <Text
              style={
                styles.editHeaderText
              }
            >
              Edit
            </Text>

          </TouchableOpacity>

        )}

      </View>

      {/* CONTENT */}

      <ScrollView
        showsVerticalScrollIndicator={
          false
        }
        contentContainerStyle={
          styles.scrollContent
        }
      >

        {/* USER CARD */}

        <View style={styles.userCard}>

          <TouchableOpacity
            onPress={
              openImageMenu
            }
            style={
              styles.avatarWrapper
            }
          >

            {UrlImage ? (

              <Image
                source={{
                  uri: UrlImage,
                }}
                style={
                  styles.avatar
                }
              />

            ) : (

              <Image
                source={require("../../assets/profil.png")}
                style={
                  styles.avatar
                }
              />

            )}

            <View
              style={
                styles.cameraOverlay
              }
            >

              <Image
                source={require("../../assets/camera.png")}
                style={
                  styles.cameraIcon
                }
              />

            </View>

          </TouchableOpacity>

          <View style={styles.userInfo}>

            <Text
              style={
                styles.pseudoText
              }
            >
              {Pseudo}
            </Text>

            <Text
              style={
                styles.nomText
              }
            >
              {Nom}
            </Text>

            <Text
              style={
                styles.emailText
              }
            >
              {Email}
            </Text>

          </View>

        </View>

        {/* FORM */}

        <View style={styles.formCard}>

          <Text
            style={
              styles.sectionLabel
            }
          >
            Personal Information
          </Text>

          <Text style={styles.label}>
            Full Name
          </Text>

          <TextInput
            value={Nom}
            editable={isEditing}
            onChangeText={setNom}
            style={[
              styles.input,

              !isEditing &&
                styles.inputDisabled,
            ]}
          />

          <Text style={styles.label}>
            Username
          </Text>

          <TextInput
            value={Pseudo}
            editable={isEditing}
            onChangeText={
              setPseudo
            }
            style={[
              styles.input,

              !isEditing &&
                styles.inputDisabled,
            ]}
          />

          <Text style={styles.label}>
            Email
          </Text>

          <TextInput
            value={Email}
            editable={false}
            style={[
              styles.input,
              styles.inputLocked,
            ]}
          />

          <Text style={styles.label}>
            Phone
          </Text>

          <TextInput
            value={Numero}
            editable={isEditing}
            onChangeText={
              setNumero
            }
            keyboardType="phone-pad"
            style={[
              styles.input,

              !isEditing &&
                styles.inputDisabled,
            ]}
          />

        </View>

        {/* BUTTONS */}

        <View
          style={
            styles.actionsSection
          }
        >

          {isEditing ? (

            <>

              <TouchableOpacity
                style={[
                  styles.btn,
                  styles.btnSave,
                ]}
                onPress={
                  handleSaveProfile
                }
                disabled={
                  isSavingState
                }
              >

                {isSavingState ? (

                  <ActivityIndicator color="#fff" />

                ) : (

                  <Text
                    style={
                      styles.btnTextWhite
                    }
                  >
                    Save
                  </Text>

                )}

              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.btn,
                  styles.btnCancel,
                ]}
                onPress={() => {

                  setIsEditing(
                    false
                  );

                }}
              >

                <Text
                  style={
                    styles.btnTextPrimary
                  }
                >
                  Cancel
                </Text>

              </TouchableOpacity>

            </>

          ) : (

            <>

              <TouchableOpacity
                style={[
                  styles.btn,
                  styles.btnLogout,
                ]}
                onPress={
                  handleLogout
                }
              >

                <Text
                  style={
                    styles.btnTextWhite
                  }
                >
                  Logout
                </Text>

              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.btn,
                  styles.btnDelete,
                ]}
                onPress={
                  handleDeleteAccount
                }
              >

                <Text
                  style={
                    styles.btnTextWhite
                  }
                >
                  Delete Account
                </Text>

              </TouchableOpacity>

            </>

          )}

        </View>

      </ScrollView>

      {/* HISTORY MODAL */}

      <Modal
        visible={
          showHistoryModal
        }
        transparent={true}
        animationType="slide"
      >

        <View
          style={
            styles.modalOverlay
          }
        >

          <View
            style={
              styles.modalCard
            }
          >

            <Text
              style={
                styles.modalTitle
              }
            >
              Photo History
            </Text>

            {photosHistory.length ===
            0 ? (

              <Text
                style={
                  styles.emptyText
                }
              >
                No photos found
              </Text>

            ) : (

              <FlatList
                data={
                  photosHistory
                }
                numColumns={2}
                keyExtractor={(
                  _,
                  index
                ) =>
                  index.toString()
                }
                renderItem={({
                  item,
                }) => (

                  <TouchableOpacity
                    style={
                      styles.historyItem
                    }
                    onPress={() => {

                      setUrlImage(
                        item
                      );

                      setShowHistoryModal(
                        false
                      );

                    }}
                  >

                    <Image
                      source={{
                        uri: item,
                      }}
                      style={
                        styles.historyImage
                      }
                    />

                  </TouchableOpacity>

                )}
              />

            )}

            <TouchableOpacity
              style={[
                styles.btn,
                styles.btnClose,
              ]}
              onPress={() => {

                setShowHistoryModal(
                  false
                );

              }}
            >

              <Text
                style={
                  styles.btnTextWhite
                }
              >
                Close
              </Text>

            </TouchableOpacity>

          </View>

        </View>

      </Modal>

    </ImageBackground>
  );
}

// ================= STYLES =================

const styles = StyleSheet.create({

  container: {
    flex: 1,
  },

  header: {

    backgroundColor:
      PALETTE.primary,

    paddingTop: 50,

    paddingBottom: 16,

    paddingHorizontal: 20,

    flexDirection: "row",

    justifyContent:
      "space-between",

    alignItems: "flex-end",
  },

  headerTitle: {

    color: "white",

    fontSize: 24,

    fontWeight: "bold",
  },

  headerSub: {

    color:
      PALETTE.accent,

    fontSize: 13,

    marginTop: 2,
  },

  editHeaderBtn: {

    backgroundColor:
      "rgba(96,165,250,0.2)",

    borderRadius: 10,

    paddingHorizontal: 14,

    paddingVertical: 7,
  },

  editHeaderText: {

    color:
      PALETTE.accent,

    fontWeight: "700",

    fontSize: 13,
  },

  scrollContent: {

    padding: 12,

    paddingBottom: 40,
  },

  userCard: {

    flexDirection: "row",

    alignItems: "center",

    backgroundColor:
      "white",

    borderRadius: 16,

    padding: 16,

    marginBottom: 10,

    elevation: 2,
  },

  avatarWrapper: {
    position: "relative",
  },

  avatar: {

    width: 72,

    height: 72,

    borderRadius: 36,

    borderWidth: 2,

    borderColor:
      PALETTE.accent,
  },

  cameraOverlay: {

    position: "absolute",

    bottom: -2,

    right: -2,

    backgroundColor:
      PALETTE.primary,

    width: 26,

    height: 26,

    borderRadius: 13,

    justifyContent:
      "center",

    alignItems: "center",

    borderWidth: 2,

    borderColor: "white",
  },

  cameraIcon: {

    width: 14,

    height: 14,

    tintColor: "#fff",
  },

  userInfo: {

    flex: 1,

    marginLeft: 14,
  },

  pseudoText: {

    fontSize: 17,

    fontWeight: "bold",

    color:
      PALETTE.primary,
  },

  nomText: {

    fontSize: 14,

    color: "#555",

    marginTop: 2,
  },

  emailText: {

    fontSize: 12,

    color: "#aaa",

    marginTop: 2,
  },

  formCard: {

    backgroundColor:
      "white",

    borderRadius: 16,

    padding: 16,

    marginBottom: 10,

    elevation: 2,
  },

  sectionLabel: {

    fontSize: 12,

    fontWeight: "700",

    color:
      PALETTE.accent,

    textTransform:
      "uppercase",

    marginBottom: 6,
  },

  label: {

    fontSize: 11,

    fontWeight: "700",

    color: "#888",

    marginTop: 12,

    marginBottom: 5,
  },

  input: {

    height: 48,

    backgroundColor:
      PALETTE.lightBg,

    borderRadius: 12,

    paddingHorizontal: 14,

    color:
      PALETTE.primary,

    fontSize: 15,

    fontWeight: "600",
  },

  inputDisabled: {

    backgroundColor:
      "#F3F4F6",

    color: "#555",
  },

  inputLocked: {

    backgroundColor:
      "#E5E7EB",

    color: "#9CA3AF",
  },

  actionsSection: {
    gap: 10,
  },

  btn: {

    height: 52,

    borderRadius: 16,

    justifyContent:
      "center",

    alignItems: "center",
  },

  btnSave: {
    backgroundColor:
      PALETTE.accent,
  },

  btnCancel: {
    backgroundColor:
      PALETTE.lightBg,
  },

  btnLogout: {
    backgroundColor:
      "#F59E0B",
  },

  btnDelete: {
    backgroundColor:
      "#EF4444",
  },

  btnClose: {
    backgroundColor:
      PALETTE.primary,

    marginTop: 16,
  },

  btnTextWhite: {

    color: "white",

    fontWeight: "700",

    fontSize: 15,
  },

  btnTextPrimary: {

    color:
      PALETTE.primary,

    fontWeight: "700",

    fontSize: 15,
  },

  modalOverlay: {

    flex: 1,

    backgroundColor:
      "rgba(0,16,68,0.6)",

    justifyContent:
      "center",

    alignItems: "center",
  },

  modalCard: {

    width: "90%",

    maxHeight: "80%",

    backgroundColor:
      "white",

    borderRadius: 24,

    padding: 20,
  },

  modalTitle: {

    fontSize: 20,

    fontWeight: "bold",

    color:
      PALETTE.primary,

    textAlign: "center",

    marginBottom: 16,
  },

  historyItem: {

    flex: 1,

    margin: 6,
  },

  historyImage: {

    width: "100%",

    aspectRatio: 1,

    borderRadius: 14,
  },

  emptyText: {

    textAlign: "center",

    color: "#aaa",

    fontSize: 15,

    marginVertical: 30,
  },

});