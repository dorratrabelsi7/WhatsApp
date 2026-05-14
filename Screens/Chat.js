// ==========================================
// CHAT.JS — VERSION CORRIGÉE + RÉACTIONS
// ✅ Appel avec vrai numéro (Numero)
// ✅ Nom et photo corrects (Pseudo, UrlImage)
// ✅ Audio enregistrement (expo-av)
// ✅ Réactions style Messenger
// ✅ UI en français
// ==========================================

import React, { useEffect, useState, useRef } from "react";

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Linking,
  Alert,
  Dimensions,
} from "react-native";

import firebase from "../Config";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import * as DocumentPicker from "expo-document-picker";
import { Audio } from "expo-av";
import EmojiSelector from "react-native-emoji-selector";

const { width } = Dimensions.get("window");
const database = firebase.database();
const ref_all_messages = database.ref("AllMessages");
const ref_all_accounts = database.ref("allaccounts");

// Convert local URI → base64
// Utilisé pour stocker localement des images/audio sous forme
// de data URL (base64). Dans une vraie app de production il est
// préférable d'uploader le fichier sur Firebase Storage et de
// sauvegarder l'URL publique au lieu d'enregistrer de gros
// documents base64 dans la Realtime Database.
const uriToBase64 = (uri) =>
  new Promise((resolve, reject) => {
    fetch(uri)
      .then((res) => res.blob())
      .then((blob) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      })
      .catch(reject);
  });

export default function Chat(props) {
  const currentid = props.route.params.currentid;
  const secondid = props.route.params.secondid;

  // ==========================================
  // STATES
  // ==========================================
  const [data, setData] = useState([]);
  const [message, setMessage] = useState("");
  const [receiver, setReceiver] = useState({});
  const [showEmoji, setShowEmoji] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState("");
  const [showMedia, setShowMedia] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [users, setUsers] = useState([]);
  const [typing, setTyping] = useState(false);

  // REACTIONS
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [selectedMsg, setSelectedMsg] = useState(null);

  // Audio states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const recordingRef = useRef(null);
  const timerRef = useRef(null);

  // ==========================================
  // CHAT ID
  // ==========================================
  const iddiscussion =
    currentid > secondid
      ? currentid + secondid
      : secondid + currentid;

  const ref_chat = ref_all_messages.child(iddiscussion).child("chat");
  const ref_typing = ref_all_messages.child(iddiscussion).child("typing");

  // ==========================================
  // ==========================================
  // ÉTAPE 1: Charger l'autre utilisateur et la liste des utilisateurs
  // DESCRIPTION: useEffect qui récupère les infos du receiver en temps réel
  // ==========================================
  useEffect(() => {
    ref_all_accounts.child(secondid).on("value", (snapshot) => {
      setReceiver(snapshot.val() || {});
    });

    ref_all_accounts.on("value", (snapshot) => {
      let d = [];
      snapshot.forEach((oneUser) => {
        d.push({ id: oneUser.key, ...oneUser.val() });
      });
      setUsers(d);
    });

    return () => {
      ref_all_accounts.child(secondid).off();
      ref_all_accounts.off();
    };
  }, []);

  // ==========================================
  // ÉTAPE 2: Charger les messages en temps réel
  // DESCRIPTION: useEffect qui écoute les messages de ce chat
  //   - Récupère tous les messages du nœud "AllMessages/{chatId}/chat"
  //   - Inverse l'ordre (plus récent en dernier pour FlatList)
  //   - Auto-scroll vers le dernier message
  // ==========================================
  useEffect(() => {
    ref_chat.on("value", (snapshot) => {
      let d = [];
      snapshot.forEach((one_msg) => {
        d.push({ key: one_msg.key, ...one_msg.val() });
      });
      setData(d.reverse());
    });

    return () => ref_chat.off();
  }, []);

  // ==========================================
  // ÉTAPE 3: Écouter le statut "Typing" de l'autre personne
  // DESCRIPTION: Affiche "En train d'écrire..." si l'autre tape un message
  // ==========================================
  useEffect(() => {
    ref_typing.on("value", (snapshot) => {
      const value = snapshot.val();

      if (value && value.userId !== currentid) {
        setTyping(value.typing);
      } else {
        setTyping(false);
      }
    });

    return () => ref_typing.off();
  }, []);

  // ==========================================
  // ÉTAPE 4: Appeler l'autre personne
  // DESCRIPTION: Récupère le numéro du receiver et ouvre l'app téléphone
  // ========================================== 
  const handleCall = () => {
    const numero = receiver?.Numero;

    if (!numero) {
      Alert.alert("Erreur", "Numéro de téléphone introuvable.");
      return;
    }

    Linking.openURL(`tel:${numero}`);
  };

  // ==========================================
  // ÉTAPE 5: Envoyer un message texte
  // DESCRIPTION: Valide le message et l'enregistre dans Firebase
  // ÉTAPES:
  //   1. Vérifier que le message n'est pas vide
  //   2. Créer un nouveau nœud dans "chat"
  //   3. Enregistrer: idsender, idreceiver, message, type, time
  //   4. Réinitialiser le statut "typing" à false
  //   5. Vider le champ de saisie
  // ==========================================
  const sendMessage = () => {
    if (message.trim() === "") return;

    const key = ref_chat.push().key;

    ref_chat.child(key).set({
      id: key,
      idsender: currentid,
      idreceiver: secondid,
      message: message,
      type: "text",
      reaction: "",
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });

    ref_typing.set({
      typing: false,
      userId: currentid,
    });

    setMessage("");
  };

  const handleTyping = (txt) => {
    setMessage(txt);

    ref_typing.set({
      typing: txt.length > 0,
      userId: currentid,
    });
  };

  // ==========================================
  // ÉTAPE 6: Prendre une photo avec la caméra
  // DESCRIPTION: Ouvre l'app caméra, prend une photo, la convertit en base64
  //   et l'enregistre dans le chat
  // ÉTAPES:
  //   1. Demander la permission d'accéder à la caméra
  //   2. Ouvrir ImagePicker.launchCameraAsync() avec qualité 0.5
  //   3. Si l'utilisateur annule, faire rien
  //   4. Convertir l'URI de la photo en base64
  //   5. Créer un message de type "image" dans Firebase
  //   6. Fermer le menu "Add"
  // ==========================================
  const openCamera = async () => {
    try {
      const { status } =
        await ImagePicker.requestCameraPermissionsAsync();

      if (status !== "granted") {
        Alert.alert("Permission refusée", "Accès caméra requis.");
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.5,
      });

      if (result.canceled) return;

      // Convertir l'image en base64 puis sauvegarder le contenu
      // dans la base de données. Remarque: stockage base64 = simple
      // mais gourmand ; pour production, uploader dans Storage.
      const base64 = await uriToBase64(result.assets[0].uri);

      const key = ref_chat.push().key;

      await ref_chat.child(key).set({
        id: key,
        idsender: currentid,
        idreceiver: secondid,
        message: base64,
        type: "image",
        reaction: "",
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });

      setShowAdd(false);
    } catch (error) {
      Alert.alert("Erreur caméra", error.message);
    }
  };

  // ==========================================
  // ÉTAPE 7: Sélectionner une photo dans la galerie
  // DESCRIPTION: Ouvre l'app galerie, sélectionne une photo, la convertit en base64
  //   et l'enregistre dans le chat
  // ÉTAPES:
  //   1. Demander la permission d'accéder à la galerie
  //   2. Ouvrir ImagePicker.launchImageLibraryAsync() avec qualité 0.5
  //   3. Si l'utilisateur annule, faire rien
  //   4. Convertir l'URI de la photo en base64
  //   5. Créer un message de type "image" dans Firebase
  //   6. Fermer le menu "Add"
  // ==========================================
  const openGallery = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== "granted") {
        Alert.alert("Permission refusée", "Accès galerie requis.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.5,
      });

      if (result.canceled) return;

      // Même logique que pour la caméra
      const base64 = await uriToBase64(result.assets[0].uri);

      const key = ref_chat.push().key;

      await ref_chat.child(key).set({
        id: key,
        idsender: currentid,
        idreceiver: secondid,
        message: base64,
        type: "image",
        reaction: "",
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });

      setShowAdd(false);
    } catch (error) {
      Alert.alert("Erreur galerie", error.message);
    }
  };

  // ==========================================
  // ÉTAPE 8: Partager sa localisation GPS
  // DESCRIPTION: Récupère la position actuelle et crée un lien Google Maps
  // ÉTAPES:
  //   1. Demander la permission d'accéder au GPS
  //   2. Récupérer la position actuelle avec Location.getCurrentPositionAsync()
  //   3. Générer une URL Google Maps avec latitude et longitude
  //   4. Créer un message de type "location" dans Firebase
  //   5. Enregistrer latitude et longitude dans le message
  //   6. Fermer le menu "Add"
  // ==========================================
  const sendLocation = async () => {
    try {
      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Permission refusée",
          "Accès localisation requis."
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      const map = `https://www.google.com/maps?q=${latitude},${longitude}`;

      const key = ref_chat.push().key;

      ref_chat.child(key).set({
        id: key,
        idsender: currentid,
        idreceiver: secondid,
        message: map,
        latitude,
        longitude,
        type: "location",
        reaction: "",
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });

      setShowAdd(false);
    } catch (error) {
      Alert.alert("Erreur localisation", error.message);
    }
  };

  // ==========================================
  // ÉTAPE 9: Partager un fichier (document)
  // DESCRIPTION: Ouvre le DocumentPicker pour sélectionner un fichier et l'enregistre
  // ÉTAPES:
  //   1. Ouvrir DocumentPicker.getDocumentAsync() pour sélectionner un fichier
  //   2. Si l'utilisateur sélectionne un fichier:
  //      - Créer un message de type "file" dans Firebase
  //      - Enregistrer l'URI et le nom du fichier
  //   3. Fermer le menu "Add"
  // ==========================================
  const sendFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({});

      if (result.assets) {
        const key = ref_chat.push().key;

        ref_chat.child(key).set({
          id: key,
          idsender: currentid,
          idreceiver: secondid,
          message: result.assets[0].uri,
          filename: result.assets[0].name,
          type: "file",
          reaction: "",
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        });
      }

      setShowAdd(false);
    } catch (error) {
      Alert.alert("Erreur fichier", error.message);
    }
  };

  // ==========================================
  // ÉTAPE 10: Démarrer l'enregistrement audio
  // DESCRIPTION: Lance l'enregistrement du microphone et affiche un timer
  // ÉTAPES:
  //   1. Demander la permission d'accéder au microphone
  //   2. Configurer le mode audio (allowsRecordingIOS, playsInSilentModeIOS)
  //   3. Créer une enregistrement avec qualité HIGH_QUALITY
  //   4. Stocker l'enregistrement dans recordingRef
  //   5. Afficher le timer de durée
  // ==========================================
  const startRecording = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Permission refusée",
          "Accès microphone requis."
        );
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // Démarrer l'enregistrement audio. L'API renvoie un objet
      // `recording` qu'on arrêtera plus tard et dont on récupérera
      // le fichier via `getURI()`.
      const { recording } =
        await Audio.Recording.createAsync(
          Audio.RecordingOptionsPresets.HIGH_QUALITY
        );

      recordingRef.current = recording;

      setIsRecording(true);
      setRecordingDuration(0);

      timerRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      Alert.alert("Erreur micro", error.message);
    }
  };

  // ==========================================
  // ÉTAPE 11: Arrêter l'enregistrement audio et l'envoyer
  // DESCRIPTION: Arrête l'enregistrement, le convertit en base64 et l'enregistre
  // ÉTAPES:
  //   1. Arrêter le timer
  //   2. Arrêter l'enregistrement avec stopAndUnloadAsync()
  //   3. Récupérer l'URI du fichier audio avec getURI()
  //   4. Convertir l'audio en base64
  //   5. Créer un message de type "audio" dans Firebase
  //   6. Enregistrer la durée de l'audio (pour affichage)
  // ==========================================
  const stopRecording = async () => {
    try {
      clearInterval(timerRef.current);

      setIsRecording(false);

      if (!recordingRef.current) return;

      await recordingRef.current.stopAndUnloadAsync();

      const uri = recordingRef.current.getURI();

      recordingRef.current = null;

      if (!uri) return;

      // Convertir audio en base64 et sauvegarder dans la DB.
      // Idem: considérer Storage pour de meilleurs usages.
      const base64 = await uriToBase64(uri);

      const key = ref_chat.push().key;

      await ref_chat.child(key).set({
        id: key,
        idsender: currentid,
        idreceiver: secondid,
        message: base64,
        duration: recordingDuration,
        type: "audio",
        reaction: "",
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });

      setRecordingDuration(0);
    } catch (error) {
      Alert.alert("Erreur audio", error.message);
    }
  };

  // ==========================================
  // PLAY AUDIO
  // ==========================================
  const playAudio = async (base64Uri) => {
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
      });

      const { sound } = await Audio.Sound.createAsync({
        uri: base64Uri,
      });

      await sound.playAsync();
    } catch (error) {
      Alert.alert("Erreur lecture", error.message);
    }
  };

  // ==========================================
  // FORMAT DURATION
  // ==========================================
  const formatDuration = (secs) => {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, "0");

    const s = (secs % 60)
      .toString()
      .padStart(2, "0");

    return `${m}:${s}`;
  };

  // ==========================================
  // REACTIONS
  // ==========================================
  const reactions = ["👍", "❤️", "😂", "😮", "😢", "😡"];

  const reactToMessage = async (msgKey, emoji) => {
    try {
      await ref_chat.child(msgKey).update({
        reaction: emoji,
      });

      setShowReactionPicker(false);
      setSelectedMsg(null);
    } catch (error) {
      Alert.alert("Erreur réaction", error.message);
    }
  };

  // ==========================================
  // FILTER
  // ==========================================
  const mediaMessages = data.filter(
    (item) => item.type === "image"
  );

  const filteredMessages =
    searchText === ""
      ? data
      : data.filter((item) =>
          item.message
            ?.toLowerCase()
            .includes(searchText.toLowerCase())
        );

  // ==========================================
  // UI
  // ==========================================
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={
        Platform.OS === "ios" ? "padding" : "height"
      }
    >
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => props.navigation.goBack()}
        >
          <Image
            source={require("../assets/left-arrow.png")}
            style={styles.headerIcon}
          />
        </TouchableOpacity>

        <View style={styles.userBox}>
          <Image
            source={
              receiver?.UrlImage
                ? { uri: receiver.UrlImage }
                : require("../assets/profil.png")
            }
            style={styles.avatar}
          />

          <View>
            <Text style={styles.username}>
              {receiver?.Pseudo ||
                receiver?.Nom ||
                "Utilisateur"}
            </Text>

            <Text style={styles.active}>
              {typing
                ? "En train d'écrire..."
                : "En ligne"}
            </Text>
          </View>
        </View>

        <TouchableOpacity onPress={handleCall}>
          <Image
            source={require("../assets/phone-call.png")}
            style={styles.callIcon}
          />
        </TouchableOpacity>
      </View>

      {/* SEARCH */}
      <View style={styles.searchBox}>
        <TextInput
          placeholder="Rechercher..."
          placeholderTextColor="#999"
          value={searchText}
          onChangeText={setSearchText}
          style={styles.searchInput}
        />
      </View>

      {/* MESSAGES */}
      <FlatList
        inverted
        data={filteredMessages}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => {
          const isMe = item.idsender === currentid;

          const selectedUser = users.find(
            (u) => u.id === item.idsender
          );

          return (
            <View
              style={{
                alignItems: isMe
                  ? "flex-end"
                  : "flex-start",
                marginVertical: 5,
                paddingHorizontal: 10,
              }}
            >
              {!isMe && (
                <View style={styles.senderRow}>
                  <Image
                    source={
                      selectedUser?.UrlImage
                        ? {
                            uri:
                              selectedUser.UrlImage,
                          }
                        : require("../assets/profil.png")
                    }
                    style={styles.senderAvatar}
                  />

                  <Text style={styles.senderName}>
                    {selectedUser?.Pseudo ||
                      selectedUser?.Nom ||
                      "Utilisateur"}
                  </Text>
                </View>
              )}

              <TouchableOpacity
                onLongPress={() => {
                  Alert.alert('Message', 'Choisir une action', [
                    {
                      text: 'Supprimer',
                      style: 'destructive',
                      onPress: () => {
                        // Supprimer le message depuis la DB
                        ref_chat.child(item.key).remove();
                      },
                    },
                    {
                      text: 'Réagir',
                      onPress: () => {
                        setSelectedMsg(item);
                        setShowReactionPicker(true);
                      },
                    },
                    { text: 'Annuler', style: 'cancel' },
                  ]);
                }}
                style={[
                  styles.bubble,
                  {
                    backgroundColor: isMe ? "#DBEAFE" : "#FFFFFF",
                  },
                ]}
              >
                {/* TEXT */}
                {item.type === "text" && (
                  <Text style={styles.bubbleText}>
                    {item.message}
                  </Text>
                )}

                {/* IMAGE */}
                {item.type === "image" && (
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedImage(item.message);
                      setModalVisible(true);
                    }}
                  >
                    <Image
                      source={{ uri: item.message }}
                      style={styles.chatImage}
                    />
                  </TouchableOpacity>
                )}

                {/* LOCATION */}
                {item.type === "location" && (
                  <TouchableOpacity
                    onPress={() =>
                      Linking.openURL(item.message)
                    }
                    style={styles.locationBubble}
                  >
                    <Text style={styles.locationIcon}>
                      📍
                    </Text>

                    <Text style={styles.locationText}>
                      Voir la localisation
                    </Text>
                  </TouchableOpacity>
                )}

                {/* FILE */}
                {item.type === "file" && (
                  <TouchableOpacity
                    onPress={() =>
                      Linking.openURL(item.message)
                    }
                    style={styles.fileBubble}
                  >
                    <Text style={styles.fileIcon}>
                      📎
                    </Text>

                    <Text style={styles.fileText}>
                      {item.filename}
                    </Text>
                  </TouchableOpacity>
                )}

                {/* AUDIO */}
                {item.type === "audio" && (
                  <TouchableOpacity
                    onPress={() =>
                      playAudio(item.message)
                    }
                    style={styles.audioBubble}
                  >
                    <Text style={styles.audioIcon}>
                      ▶️
                    </Text>

                    <View style={styles.audioWave}>
                      {[...Array(12)].map((_, i) => (
                        <View
                          key={i}
                          style={[
                            styles.audioBar,
                            {
                              height:
                                6 +
                                Math.random() * 14,
                            },
                          ]}
                        />
                      ))}
                    </View>

                    <Text
                      style={styles.audioDuration}
                    >
                      {formatDuration(
                        item.duration || 0
                      )}
                    </Text>
                  </TouchableOpacity>
                )}

                {/* REACTION */}
                {item.reaction ? (
                  <View style={styles.reactionBox}>
                    <Text style={styles.reactionText}>
                      {item.reaction}
                    </Text>
                  </View>
                ) : null}

                <Text style={styles.time}>
                  {item.time}
                </Text>
              </TouchableOpacity>
            </View>
          );
        }}
      />

      {/* ADD MENU */}
      {showAdd && (
        <View style={styles.addMenu}>
          {[
            {
              icon: require("../assets/camera.png"),
              label: "Caméra",
              onPress: openCamera,
            },
            {
              icon: require("../assets/galery.png"),
              label: "Galerie",
              onPress: openGallery,
            },
            {
              icon: require("../assets/map.png"),
              label: "Localisation",
              onPress: sendLocation,
            },
            {
              icon: require("../assets/add.png"),
              label: "Fichier",
              onPress: sendFile,
            },
            {
              icon: require("../assets/sharedmedia.png"),
              label: "Médias partagés",
              onPress: () => {
                setShowMedia(true);
                setShowAdd(false);
              },
            },
          ].map((item, i) => (
            <TouchableOpacity
              key={i}
              style={styles.menuItem}
              onPress={item.onPress}
            >
              <Image
                source={item.icon}
                style={styles.menuIcon}
              />

              <Text style={styles.menuText}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* INPUT */}
      <View style={styles.bottom}>
        <TouchableOpacity
          onPress={() => setShowAdd(!showAdd)}
        >
          <Image
            source={require("../assets/add.png")}
            style={styles.bottomIcon}
          />
        </TouchableOpacity>

        <TextInput
          placeholder="Aa"
          placeholderTextColor="#999"
          value={message}
          onChangeText={handleTyping}
          style={styles.input}
          multiline
        />

        <TouchableOpacity
          onPressIn={startRecording}
          onPressOut={stopRecording}
        >
          <View
            style={[
              styles.audioBtn,
              isRecording &&
                styles.audioBtnActive,
            ]}
          >
            <Image
              source={require("../assets/audio.png")}
              style={[
                styles.bottomIcon,
                {
                  tintColor: isRecording
                    ? "#EF4444"
                    : "#001044",
                },
              ]}
            />

            {isRecording && (
              <Text style={styles.recDuration}>
                {formatDuration(recordingDuration)}
              </Text>
            )}
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setShowEmoji(!showEmoji)}
        >
          <Image
            source={require("../assets/happy-face.png")}
            style={styles.bottomIcon}
          />
        </TouchableOpacity>

        <TouchableOpacity onPress={sendMessage}>
          <Image
            source={require("../assets/sendmsg.png")}
            style={styles.bottomIcon}
          />
        </TouchableOpacity>
      </View>

      {/* EMOJI PICKER */}
      {showEmoji && (
        <View style={{ height: 320 }}>
          <EmojiSelector
            onEmojiSelected={(emoji) =>
              setMessage(message + emoji)
            }
            columns={8}
            showSearchBar
          />
        </View>
      )}

      {/* REACTION PICKER */}
      <Modal
        visible={showReactionPicker}
        transparent
        animationType="fade"
      >
        <TouchableOpacity
          style={styles.reactionOverlay}
          activeOpacity={1}
          onPress={() => {
            setShowReactionPicker(false);
            setSelectedMsg(null);
          }}
        >
          <View style={styles.reactionPicker}>
            {reactions.map((emoji, index) => (
              <TouchableOpacity
                key={index}
                onPress={() =>
                  reactToMessage(
                    selectedMsg.key,
                    emoji
                  )
                }
                style={styles.reactionBtn}
              >
                <Text style={styles.reactionEmoji}>
                  {emoji}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* IMAGE MODAL */}
      <Modal visible={modalVisible} transparent>
        <View style={styles.modal}>
          <TouchableOpacity
            onPress={() => setModalVisible(false)}
            style={styles.modalClose}
          >
            <Text
              style={{
                color: "white",
                fontSize: 32,
              }}
            >
              ✕
            </Text>
          </TouchableOpacity>

          <Image
            source={{ uri: selectedImage }}
            style={{
              width: "100%",
              height: "90%",
            }}
            resizeMode="contain"
          />
        </View>
      </Modal>

      {/* SHARED MEDIA */}
      <Modal visible={showMedia}>
        <View style={styles.mediaModal}>
          <Text style={styles.mediaTitle}>
            Médias partagés
          </Text>

          <FlatList
            data={mediaMessages}
            numColumns={3}
            keyExtractor={(item) => item.key}
            renderItem={({ item }) => (
              <Image
                source={{ uri: item.message }}
                style={{
                  width: width / 3 - 10,
                  height: width / 3 - 10,
                  margin: 5,
                  borderRadius: 15,
                }}
              />
            )}
          />

          <TouchableOpacity
            onPress={() => setShowMedia(false)}
            style={styles.mediaClose}
          >
            <Text style={styles.mediaCloseText}>
              Fermer
            </Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

// ==========================================
// STYLES
// ==========================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#EEF4FF",
  },

  header: {
    height: 100,
    backgroundColor: "#001044",
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 40,
    paddingHorizontal: 15,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },

  headerIcon: {
    width: 24,
    height: 24,
    tintColor: "white",
  },

  userBox: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginLeft: 15,
  },

  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
    borderWidth: 2,
    borderColor: "#60A5FA",
  },

  username: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },

  active: {
    color: "#60A5FA",
    marginTop: 3,
    fontSize: 13,
  },

  callIcon: {
    width: 24,
    height: 24,
    tintColor: "white",
  },

  searchBox: {
    padding: 10,
  },

  searchInput: {
    backgroundColor: "white",
    height: 46,
    borderRadius: 15,
    paddingHorizontal: 15,
    fontSize: 14,
    color: "#001044",
  },

  senderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 5,
  },

  senderAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 8,
  },

  senderName: {
    fontWeight: "bold",
    color: "#001044",
    fontSize: 13,
  },

  bubble: {
    padding: 12,
    borderRadius: 20,
    marginHorizontal: 10,
    maxWidth: "75%",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 3,
    position: "relative",
  },

  bubbleText: {
    color: "#001044",
    fontSize: 15,
  },

  chatImage: {
    width: 220,
    height: 220,
    borderRadius: 15,
  },

  locationBubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  locationIcon: {
    fontSize: 20,
  },

  locationText: {
    color: "#001044",
    fontWeight: "600",
  },

  fileBubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  fileIcon: {
    fontSize: 18,
  },

  fileText: {
    color: "#001044",
    fontWeight: "600",
    maxWidth: 160,
  },

  audioBubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },

  audioIcon: {
    fontSize: 20,
  },

  audioWave: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },

  audioBar: {
    width: 3,
    backgroundColor: "#60A5FA",
    borderRadius: 2,
  },

  audioDuration: {
    color: "#6B7280",
    fontSize: 12,
  },

  // REACTIONS
  reactionBox: {
    position: "absolute",
    bottom: -12,
    right: 10,
    backgroundColor: "white",
    borderRadius: 20,
    paddingHorizontal: 6,
    paddingVertical: 2,
    elevation: 4,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  reactionText: {
    fontSize: 16,
  },

  reactionOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.2)",
  },

  reactionPicker: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 40,
    paddingVertical: 12,
    paddingHorizontal: 14,
    elevation: 10,
  },

  reactionBtn: {
    marginHorizontal: 6,
  },

  reactionEmoji: {
    fontSize: 30,
  },

  time: {
    fontSize: 10,
    color: "#9CA3AF",
    marginTop: 5,
    alignSelf: "flex-end",
  },

  bottom: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    margin: 10,
    borderRadius: 35,
    paddingHorizontal: 15,
    paddingVertical: 10,
    elevation: 10,
  },

  input: {
    flex: 1,
    paddingHorizontal: 10,
    fontSize: 16,
    color: "#001044",
    maxHeight: 100,
  },

  bottomIcon: {
    width: 26,
    height: 26,
    tintColor: "#001044",
    marginHorizontal: 4,
  },

  audioBtn: {
    justifyContent: "center",
    alignItems: "center",
  },

  audioBtnActive: {
    backgroundColor: "#FEE2E2",
    borderRadius: 20,
    padding: 4,
  },

  recDuration: {
    fontSize: 10,
    color: "#EF4444",
    fontWeight: "700",
    marginTop: 2,
  },

  addMenu: {
    position: "absolute",
    bottom: 85,
    left: 15,
    backgroundColor: "white",
    borderRadius: 20,
    width: 220,
    elevation: 10,
    zIndex: 999,
  },

  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },

  menuIcon: {
    width: 24,
    height: 24,
    tintColor: "#001044",
    marginRight: 12,
  },

  menuText: {
    fontSize: 16,
    color: "#001044",
    fontWeight: "600",
  },

  modal: {
    flex: 1,
    backgroundColor: "black",
    justifyContent: "center",
    alignItems: "center",
  },

  modalClose: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
  },

  mediaModal: {
    flex: 1,
    backgroundColor: "#EEF4FF",
    paddingTop: 60,
  },

  mediaTitle: {
    fontSize: 24,
    textAlign: "center",
    fontWeight: "bold",
    color: "#001044",
    marginBottom: 16,
  },

  mediaClose: {
    backgroundColor: "#001044",
    margin: 20,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
  },

  mediaCloseText: {
    color: "white",
    fontWeight: "700",
    fontSize: 16,
  },
});