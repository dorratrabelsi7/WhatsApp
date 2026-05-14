// Configuration Firebase / Supabase
// Ce fichier initialise Firebase (compat) et crée aussi
// un client Supabase. Il centralise les informations
// d'authentification et le `storageBucket` utilisé pour
// stocker les images utilisateurs.
// Utilisation:
// - Importer `firebase` pour utiliser `firebase.auth()`,
//   `firebase.database()` et `firebase.storage()`.
// - Importer `supabase` si vous utilisez Supabase pour
//   d'autres services (optionnel dans ce projet).

// Import the functions you need from the SDKs you need
import app from "firebase/compat/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries
import "firebase/compat/auth";
import "firebase/compat/database";
import "firebase/compat/functions";
import "firebase/compat/firestore";


// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyArl1FkKue5PslVTqx4J1FwQYTBfZ7tRFc",
  authDomain: "whatsapp-ab97d.firebaseapp.com",
  projectId: "whatsapp-ab97d",
  storageBucket: "whatsapp-ab97d.firebasestorage.app",
  messagingSenderId: "85250920773",
  appId: "1:85250920773:web:1bb236cc232b2caf6c6e2c"
};

// Initialize Firebase
const firebase = app.initializeApp(firebaseConfig);
export default firebase;

// NOTE: storageBucket indique où sont stockées les images
// utilisateurs (Firebase Storage). Par exemple, les images
// uploadées peuvent être accessibles via `firebase.storage()`:
//   const storageRef = firebase.storage().ref('profile_images/userid.jpg')
//   const url = await storageRef.getDownloadURL()
// Dans ce projet beaucoup d'images (photos utilisateurs) sont
// stockées dans Firebase Storage et on enregistre l'URL dans
// la base de données (Realtime Database / Firestore).

import { createClient } from "@supabase/supabase-js";
const supabaseUrl = "https://frbfpbrpbdkcmnflqvfs.supabase.co";
const supabaseKey = "sb_publishable_-6Ak3dJvKv7Gl5DqDOU6UQ_LOWzNTEg";
const supabase = createClient(supabaseUrl, supabaseKey);
export { supabase };
