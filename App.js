// App.js — point d'entrée de navigation
// Ce fichier définit la navigation principale (Stack Navigator)
// et les écrans clés : `Auth`, `SignUp`, `Home`, `Chat`, etc.
// Pour ajouter une nouvelle screen (ex: `ForgotPassword`),
// l'ajouter ici et lier la navigation depuis `Auth`.

import { NavigationContainer } from "@react-navigation/native";
import Home from "./Screens/Home";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Auth from "./Screens/Auth";
import SignUp from "./Screens/SignUp";
import MyAccount from "./Screens/Home/MyAccount";
import Chat from "./Screens/Chat";
import GroupChat from "./Screens/Home/GroupChat";
import Calls from "./Screens/Home/Calls";


const Stack = createNativeStackNavigator();


export default function App() {
  return <NavigationContainer> 
    <Stack.Navigator screenOptions={{headerShown:false}}>
      <Stack.Screen name="Auth" component={Auth}></Stack.Screen>
      <Stack.Screen name="SignUp" component={SignUp}></Stack.Screen>
      <Stack.Screen name="Home" component={Home}></Stack.Screen>
      <Stack.Screen name="MyAccount" component={MyAccount}></Stack.Screen>
      <Stack.Screen name="Chat" component={Chat}></Stack.Screen>
      <Stack.Screen name="GroupChat" component={GroupChat}></Stack.Screen>
      <Stack.Screen name="Calls" component={Calls}></Stack.Screen>
    </Stack.Navigator>
  </NavigationContainer> ;
}