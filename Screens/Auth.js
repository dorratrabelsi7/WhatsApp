import { StatusBar } from 'expo-status-bar';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
 TouchableOpacity,
  Switch,
  ScrollView,
  ImageBackground,
  Modal,
  Alert,
} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';

import firebase from "../Config";

// `Auth.js` — écran de connexion
// Étapes principales:
// 1) Saisir email / mot de passe
// 2) Option "Remember Me" enregistre l'email localement via AsyncStorage
// 3) Connexion via `firebase.auth().signInWithEmailAndPassword`
// 4) Si l'utilisateur a oublié son mot de passe, on ouvre un modal
//    qui appelle `firebase.auth().sendPasswordResetEmail(email)`
// 5) En cas de succès, l'utilisateur reçoit un email pour réinitialiser
//    son mot de passe (voir console Firebase > Auth > Emails)

const auth = firebase.auth();

export default function Auth(props) {

  // LOGIN
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // REMEMBER ME
  const [rememberMe, setRememberMe] = useState(false);

  // SHOW PASSWORD
  const [showPassword, setShowPassword] = useState(false);

  // FORGOT PASSWORD
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');

  // LOAD SAVED EMAIL (LOCAL STORAGE)
  useEffect(() => {

    const loadSavedEmail = async () => {

      try {

        const savedEmail =
          await AsyncStorage.getItem('rememberedEmail');

        if (savedEmail) {

          setEmail(savedEmail);
          setRememberMe(true);

        }

      } catch (error) {

        console.log(error);

      }
    };

    loadSavedEmail();

  }, []);

  // ========================================
  // FONCTION: handleRememberMe
  // DESCRIPTION: Enregistre ou supprime l'email de l'utilisateur
  //              dans AsyncStorage (stockage local du téléphone)
  // PARAMÈTRES: value (boolean) - true pour sauvegarder, false pour supprimer
  // UTILISÉ: Quand l'utilisateur change l'état du checkbox "Remember Me"
  // ========================================
  const handleRememberMe = async (value) => {

    setRememberMe(value);

    try {

      if (value) {

        await AsyncStorage.setItem(
          'rememberedEmail',
          email
        );

      } else {

        await AsyncStorage.removeItem(
          'rememberedEmail'
        );

      }

    } catch (error) {

      console.log(error);

    }
  };

  // ========================================
  // FONCTION: handleLogin
  // DESCRIPTION: Connexion de l'utilisateur via Firebase Auth
  // ÉTAPES:
  //   1. Valider que email et password ne sont pas vides
  //   2. Appeler firebase.auth().signInWithEmailAndPassword()
  //   3. Si succès: récupérer userid (user.uid)
  //   4. Gérer "Remember Me": enregistrer email localement si coché
  //   5. Rediriger vers Home avec le userid
  //   6. Si erreur: afficher alerte d'erreur (email/mdp incorrect)
  // RETOUR: Aucun (navigation ou alerte)
  // ========================================
  const handleLogin = async () => {

    if (!email.trim() || !password.trim()) {

      Alert.alert(
        "Error",
        "Please enter email and password"
      );

      return;
    }

    try {

      const userCredential =
        await auth.signInWithEmailAndPassword(
          email.trim(),
          password
        );

      const userid = userCredential.user.uid;

      // SAVE EMAIL LOCAL STORAGE
      if (rememberMe) {

        await AsyncStorage.setItem(
          'rememberedEmail',
          email
        );

      } else {

        await AsyncStorage.removeItem(
          'rememberedEmail'
        );

      }

      Alert.alert(
        "Success",
        "Login successful"
      );

      props.navigation.replace("Home", {
        userid: userid
      });

    } catch (error) {

      Alert.alert(
        "Login Error",
        "Email or password incorrect"
      );

    }
  };

  // ========================================
  // FONCTION: handleSendResetEmail
  // DESCRIPTION: Envoie un email de réinitialisation de mot de passe
  //              via Firebase Authentication
  // ÉTAPES:
  //   1. Valider que l'email n'est pas vide
  //   2. Appeler firebase.auth().sendPasswordResetEmail(email)
  //   3. Si succès: afficher alerte de confirmation + fermer modal
  //   4. Si erreur: afficher le message d'erreur
  //      - "user-not-found": cet email n'existe pas
  //      - "invalid-email": format email invalide
  //      - autres: message d'erreur général
  // NOTE: L'utilisateur recevra un email avec un lien pour réinitialiser
  //       le mot de passe (valable 24h)
  // UTILISÉ: Quand l'utilisateur clique "Send Reset Email" dans le modal
  // ========================================
  const handleSendResetEmail = async () => {

    if (!forgotEmail.trim()) {

      Alert.alert(
        "Error",
        "Please enter your email"
      );

      return;
    }

    try {

      await auth.sendPasswordResetEmail(
        forgotEmail.trim()
      );

      Alert.alert(
        "Email Sent",
        `Password reset email sent to:\n\n${forgotEmail}`,
        [
          {
            text: "OK",
            onPress: () => {
              setShowForgotModal(false);
              setForgotEmail('');
            }
          }
        ]
      );

    } catch (error) {

      if (error.code === "auth/user-not-found") {

        Alert.alert(
          "Error",
          "Email not found"
        );

      } else if (error.code === "auth/invalid-email") {

        Alert.alert(
          "Error",
          "Invalid email"
        );

      } else {

        Alert.alert(
          "Error",
          error.message
        );

      }
    }
  };

  return (

    <ImageBackground
      source={require('../assets/bg.jpg')}
      style={styles.container}
    >

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >

        <View style={styles.card}>

          {/* TITLE */}
          <Text style={styles.welcomeTitle}>
            Welcome Back
          </Text>

          {/* EMAIL */}
          <TextInput
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
            placeholder="Email address"
            placeholderTextColor="#999"
          />

          {/* PASSWORD */}
          <View style={styles.passwordContainer}>

            <TextInput
              value={password}
              onChangeText={setPassword}
              style={styles.passwordInput}
              placeholder="Password"
              placeholderTextColor="#999"
              secureTextEntry={!showPassword}
            />

            <TouchableOpacity
              onPress={() =>
                setShowPassword(!showPassword)
              }
              style={styles.eyeIcon}
            >

              <Ionicons
                name={
                  showPassword
                    ? 'eye-outline'
                    : 'eye-off-outline'
                }
                size={24}
                color="#007BFF"
              />

            </TouchableOpacity>

          </View>

          {/* FORGOT PASSWORD */}
          <TouchableOpacity
            style={styles.forgotLink}
            onPress={() => {
              setShowForgotModal(true);
            }}
          >

            <Text style={styles.forgotText}>
              Forgot Password?
            </Text>

          </TouchableOpacity>

          {/* REMEMBER ME */}
          <View style={styles.rememberMeSection}>

            <Switch
              value={rememberMe}
              onValueChange={handleRememberMe}
              trackColor={{
                false: '#D1D5DB',
                true: '#93C5FD'
              }}
              thumbColor={
                rememberMe
                  ? '#2563EB'
                  : '#F3F4F6'
              }
            />

            <Text style={styles.rememberMeText}>
              Remember Me
            </Text>

          </View>

          {/* LOGIN BUTTON */}
          <TouchableOpacity
            onPress={handleLogin}
            style={styles.loginButton}
          >

            <LinearGradient
              colors={['#001044', '#1F3A70']}
              style={styles.buttonGradient}
            >

              <Text style={styles.loginButtonText}>
                Login
              </Text>

            </LinearGradient>

          </TouchableOpacity>

          {/* SIGN UP */}
          <View style={styles.signupContainer}>

            <Text style={styles.signupText}>
              Are you a new member?
            </Text>

            <TouchableOpacity
              onPress={() =>
                props.navigation.navigate("SignUp")
              }
            >

              <Text style={styles.signupLink}>
                Sign Up
              </Text>

            </TouchableOpacity>

          </View>

        </View>

      </ScrollView>

      {/* FORGOT PASSWORD MODAL */}
      <Modal
        visible={showForgotModal}
        transparent={true}
        animationType="slide"
      >

        <View style={styles.modalOverlay}>

          <View style={styles.modalCard}>

            <Text style={styles.modalTitle}>
              Forgot Password
            </Text>

            <TextInput
              value={forgotEmail}
              onChangeText={setForgotEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
              placeholder="Enter your email"
              placeholderTextColor="#999"
            />

            {/* SEND EMAIL BUTTON */}
            <TouchableOpacity
              onPress={handleSendResetEmail}
              style={styles.loginButton}
            >

              <LinearGradient
                colors={['#001044', '#1F3A70']}
                style={styles.buttonGradient}
              >

                <Text style={styles.loginButtonText}>
                  Send Reset Email
                </Text>

              </LinearGradient>

            </TouchableOpacity>

            {/* CANCEL */}
            <TouchableOpacity
              onPress={() => {
                setShowForgotModal(false);
              }}
              style={styles.cancelButton}
            >

              <Text style={styles.cancelButtonText}>
                Cancel
              </Text>

            </TouchableOpacity>

          </View>

        </View>

      </Modal>

      <StatusBar style="dark" />

    </ImageBackground>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },

  // SAME STYLE AS SIGNUP
  card: {
    width: '85%',
    backgroundColor: 'rgba(255,255,255,0.99)',
    borderRadius: 25,
    padding: 30,
  },

  welcomeTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#001044',
    marginBottom: 25,
    textAlign: 'center',
  },

  // SAME INPUT COLOR AS SIGNUP
  input: {
    width: '100%',
    height: 50,
    backgroundColor: 'rgba(96,165,250,0.08)',
    marginBottom: 15,
    borderRadius: 12,
    paddingHorizontal: 16,
    color: '#001044',
    borderWidth: 1.5,
    borderColor: 'rgba(96,165,250,0.3)',
  },

  // SAME PASSWORD STYLE AS SIGNUP
  passwordContainer: {
    width: '100%',
    height: 50,
    backgroundColor: 'rgba(96,165,250,0.08)',
    marginBottom: 15,
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(96,165,250,0.3)',
    flexDirection: 'row',
    alignItems: 'center',
  },

  passwordInput: {
    flex: 1,
    color: '#001044',
  },

  eyeIcon: {
    padding: 8,
  },

  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: 15,
  },

  // SAME BLUE AS SIGNUP
  forgotText: {
    color: '#60A5FA',
    fontWeight: '700',
  },

  rememberMeSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },

  // SAME BLUE AS SIGNUP
  rememberMeText: {
    marginLeft: 10,
    color: '#001044',
    fontWeight: '600',
    fontSize: 14,
  },

  loginButton: {
    width: '100%',
    height: 50,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 15,
  },

  buttonGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },

  signupContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
  },

  signupText: {
    color: '#555',
  },

  // SAME BLUE AS SIGNUP
  signupLink: {
    color: '#60A5FA',
    fontWeight: '700',
    marginLeft: 5,
  },

  // MODAL
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // SAME CARD STYLE AS SIGNUP
  modalCard: {
    width: '90%',
    backgroundColor: 'rgba(255,255,255,0.99)',
    borderRadius: 25,
    padding: 30,
  },

  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#001044',
    marginBottom: 25,
    textAlign: 'center',
  },

  cancelButton: {
    marginTop: 10,
    alignItems: 'center',
  },

  // SAME BLUE AS SIGNUP
  cancelButtonText: {
    color: '#60A5FA',
    fontWeight: '700',
    fontSize: 16,
  },

});