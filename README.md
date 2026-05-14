# DorraTrabelsiWhatsApp — Guide rapide

Ce dépôt est une application de chat construite avec Expo / React Native
et Firebase (Realtime Database, Auth, Storage). Ci-dessous les étapes
principales et où trouver les parties importantes du code.

## Installation

1. Installer les dépendances:

```bash
npm install
```

2. Démarrer Expo:

```bash
npm start
# ou
expo start
```

3. Lancer sur Android / iOS via Expo Go (scanner le QR) ou `expo start --android`.

## Fichiers clés et rôle

- `Config/index.js`: configuration Firebase / Supabase (clés, storageBucket). Utiliser
  `firebase.auth()` pour l'auth, `firebase.database()` pour les messages, et
  `firebase.storage()` pour stocker les images utilisateurs.
- `App.js`: navigation principale (Stack). Ajouter ici de nouvelles screens.
- `Screens/Auth.js`: écran de connexion. Contient la logique de login,
  la gestion "Remember Me" (AsyncStorage) et le modal "Forgot Password"
  qui appelle `sendPasswordResetEmail`.
- `Screens/SignUp.js`: écran d'inscription (création de compte via Firebase).
- `Screens/Chat.js`: logique de chat (envoi texte, image, audio, localisation,
  fichiers). Les images et audio sont stockées puis la valeur est sauvegardée
  dans la database (souvent sous forme d'URL ou base64 selon le flow).

## Mot de passe oublié

- Dans `Screens/Auth.js` le modal "Forgot Password" appelle:

```js
firebase.auth().sendPasswordResetEmail(email)
```

- L'utilisateur reçoit un email (configurer les templates d'email dans
  la console Firebase si nécessaire).

## Stockage des images

- Images statiques de l'app: dossier `assets/`.
- Images utilisateurs: généralement stockées dans Firebase Storage en
  utilisant `storageBucket` défini dans `Config/index.js`. On sauvegarde
  ensuite l'URL retournée dans la base de données pour l'affichage.

Exemple d'upload (concept):

```js
const storageRef = firebase.storage().ref(`profile_images/${userId}.jpg`);
await storageRef.put(blob);
const url = await storageRef.getDownloadURL();
// puis enregistrer `url` dans la database
```

## Ajout d'une nouvelle screen (ex: `ForgotPassword` séparée)

1. Créer `Screens/ForgotPassword.js` (formulaire email + bouton envoyer).
2. Ajouter la route dans `App.js` (Stack.Screen).
3. Appeler `firebase.auth().sendPasswordResetEmail(email)` et afficher
   un message de confirmation.

## Tests & Débogage

- Pour vérifier les emails envoyés (reset password), consulter la
  section `Auth` dans la console Firebase.
- Pour le storage, vérifier Firebase Storage > Files pour voir les fichiers
  uploadés.

## Où aller ensuite

- Voulez-vous que je crée un écran `Screens/ForgotPassword.js` dédié et
  ajoute le lien depuis `Auth.js` ?

---
Commentaires ajoutés dans les fichiers de l'interface pour expliquer
les étapes principales et faciliter la lecture du projet.
