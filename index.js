// index.js — Expo entry point
// Ce fichier est très simple : il enregistre le composant `App`
// comme racine de l'application. Pour démarrer l'app en local
// utilisez `expo start` depuis la racine du projet.

import { registerRootComponent } from 'expo';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
