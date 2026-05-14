import { StatusBar } from 'expo-status-bar';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  TouchableOpacity,
  ScrollView,
  ImageBackground,
  Alert,
} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';

import firebase from "../Config";

// `SignUp.js` — écran d'inscription
// Rappels:
// - Valide les champs localement (match password, longueur >= 6)
// - Utilise `firebase.auth().createUserWithEmailAndPassword` pour créer
//   un compte. Après création, redirige vers l'écran de connexion.
// - Les erreurs courantes (email déjà utilisé, email invalide)
//   sont interceptées et affichées à l'utilisateur via `Alert`.

const auth = firebase.auth();

export default function SignUp(props) {

  // STATES
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // SHOW PASSWORD
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // ========================================
  // FONCTION: handleSignUp
  // DESCRIPTION: Crée un nouveau compte utilisateur via Firebase Auth
  // ÉTAPES:
  //   1. Valider que tous les champs sont remplis (email, password, confirm)
  //   2. Vérifier que les deux mots de passe correspondent
  //   3. Vérifier que le mot de passe a au moins 6 caractères
  //   4. Appeler firebase.auth().createUserWithEmailAndPassword()
  //   5. Si succès: afficher alerte + rediriger vers Auth (login)
  //   6. Si erreur: gérer les codes d'erreur:
  //      - "auth/email-already-in-use": cet email existe déjà
  //      - "auth/invalid-email": format email invalide
  //      - autres: afficher message d'erreur général
  // RETOUR: Aucun (navigation ou alerte)
  // ========================================
  const handleSignUp = async () => {

    // CHECK FIELDS
    if (!email.trim() || !password || !confirmPassword) {

      Alert.alert(
        "Error",
        "Please fill in all fields"
      );

      return;
    }

    // CHECK PASSWORD MATCH
    if (password !== confirmPassword) {

      Alert.alert(
        "Error",
        "Passwords do not match"
      );

      return;
    }

    // CHECK PASSWORD LENGTH
    if (password.length < 6) {

      Alert.alert(
        "Error",
        "Password must be at least 6 characters"
      );

      return;
    }

    try {

      // CREATE USER
      const userCredential =
        await auth.createUserWithEmailAndPassword(
          email.trim(),
          password
        );

      console.log(
        "USER CREATED :",
        userCredential.user
      );

      Alert.alert(
        "Success",
        "Account created successfully!"
      );

      // GO TO LOGIN
      props.navigation.replace("Auth");

    } catch (error) {

      console.log(error);

      if (error.code === 'auth/email-already-in-use') {

        Alert.alert(
          "Error",
          "This email already exists"
        );

      } else if (error.code === 'auth/invalid-email') {

        Alert.alert(
          "Error",
          "Invalid email address"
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
          <Text style={styles.title}>
            Create Account
          </Text>

          {/* EMAIL */}
          <TextInput
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            placeholder="Email address"
            placeholderTextColor="#999"
            keyboardType="email-address"
            autoCapitalize="none"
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
                color="#60A5FA"
              />

            </TouchableOpacity>

          </View>

          {/* CONFIRM PASSWORD */}
          <View style={styles.passwordContainer}>

            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              style={styles.passwordInput}
              placeholder="Confirm Password"
              placeholderTextColor="#999"
              secureTextEntry={!showConfirmPassword}
            />

            <TouchableOpacity
              onPress={() =>
                setShowConfirmPassword(
                  !showConfirmPassword
                )
              }
              style={styles.eyeIcon}
            >

              <Ionicons
                name={
                  showConfirmPassword
                    ? 'eye-outline'
                    : 'eye-off-outline'
                }
                size={24}
                color="#60A5FA"
              />

            </TouchableOpacity>

          </View>

          {/* SIGN UP BUTTON */}
          <TouchableOpacity
            onPress={handleSignUp}
            style={styles.signupButton}
          >

            <LinearGradient
              colors={['#001044', '#1F3A70']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.buttonGradient}
            >

              <Text style={styles.signupButtonText}>
                Sign Up
              </Text>

            </LinearGradient>

          </TouchableOpacity>

          

          {/* LOGIN LINK */}
          <View style={styles.loginContainer}>

            <Text style={styles.loginText}>
              Already have an account?
            </Text>

            <TouchableOpacity
              onPress={() =>
                props.navigation.navigate("Auth")
              }
            >

              <Text style={styles.loginLink}>
                Login
              </Text>

            </TouchableOpacity>

          </View>

        </View>

      </ScrollView>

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
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },

  card: {
    width: '85%',
    backgroundColor: 'rgba(255,255,255,0.99)',
    borderRadius: 25,
    padding: 30,

    borderWidth: 1.5,
    borderColor: 'rgba(0,16,68,0.2)',

    shadowColor: '#001044',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },

  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#001044',
    marginBottom: 25,
    textAlign: 'center',
  },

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

  signupButton: {
    width: '100%',
    height: 50,
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 10,
    marginBottom: 15,
  },

  buttonGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  signupButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
  },

  backButton: {
    width: '100%',
    height: 50,

    borderRadius: 12,

    backgroundColor: 'rgba(96,165,250,0.1)',

    borderWidth: 1.5,
    borderColor: 'rgba(96,165,250,0.3)',

    justifyContent: 'center',
    alignItems: 'center',
  },

  backButtonText: {
    color: '#001044',
    fontSize: 15,
    fontWeight: '700',
  },

  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },

  loginText: {
    color: '#555',
    fontSize: 13,
  },

  loginLink: {
    color: '#60A5FA',
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 5,
  },

});