// Home.js — Conteneur principal après authentification
// Ce composant définit un `BottomTabNavigator` avec quatre onglets :
// - `ListAccount` : liste des contacts / chats
// - `Calls` : écran des appels
// - `Groupe` : gestion des groupes / forum
// - `MyAccount` : profil utilisateur
// Chaque écran reçoit `userid` via `initialParams` pour pouvoir
// récupérer et filtrer les données côté utilisateur.

import { View, Text, Image, StyleSheet } from 'react-native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from "@expo/vector-icons";

import ListAccount from './Home/ListAccount';
import Groupe from './Home/Groupe';
import MyAccount from './Home/MyAccount';
import Calls from './Home/Calls';
import Statuts from './Home/Statuts';

const Tabs = createBottomTabNavigator();

export default function Home(props) {
  const userid = props.route.params.userid;

  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({

        headerShown: false,

        tabBarStyle: {
          height: 70,
          backgroundColor: "#FFFFFF",
          borderTopLeftRadius: 25,
          borderTopRightRadius: 25,
          borderTopWidth: 0,
          elevation: 20,
          shadowColor: "#001044",
          shadowOpacity: 0.12,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: -4 },
          paddingBottom: 8,
          paddingTop: 6,
          position: "absolute",
        },

        tabBarActiveTintColor: "#60A5FA",

        tabBarInactiveTintColor: "#9CA3AF",

        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "600",
          marginTop: 2,
        },

        tabBarIcon: ({ focused, color }) => {

          let iconName;

          if (route.name === "ListAccount") {
            iconName = focused
              ? "chatbubbles"
              : "chatbubbles-outline";
          }

          if (route.name === "Calls") {
            iconName = focused
              ? "call"
              : "call-outline";
          }

          if (route.name === "Groupe") {
            iconName = focused
              ? "people"
              : "people-outline";
          }

          if (route.name === "MyAccount") {
            iconName = focused
              ? "person-circle"
              : "person-circle-outline";
          }

          if (route.name === "Statuts") {
            iconName = focused ? "stats-chart" : "stats-chart";
          }

          return (
            <View style={[
              styles.iconWrapper,
              focused && styles.iconActive,
            ]}>
              <Ionicons
                name={iconName}
                size={24}
                color={color}
              />
            </View>
          );
        },

      })}
    >

      <Tabs.Screen
        name="ListAccount"
        component={ListAccount}
        options={{ title: "Chats" }}
        initialParams={{ userid: userid }}
      />

      <Tabs.Screen
        name="Calls"
        component={Calls}
        options={{ title: "Appels" }}
        initialParams={{ userid: userid }}
      />

      <Tabs.Screen
        name="Groupe"
        component={Groupe}
        options={{ title: "Groupes" }}
        initialParams={{ userid: userid }}
      />

      <Tabs.Screen
        name="Statuts"
        component={Statuts}
        options={{ title: "Statuts" }}
        initialParams={{ userid: userid }}
      />

      <Tabs.Screen
        name="MyAccount"
        component={MyAccount}
        options={{ title: "Profil" }}
        initialParams={{ userid: userid }}
      />

    </Tabs.Navigator>
  );
}

const styles = StyleSheet.create({

  iconWrapper: {
    width: 44,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },

  iconActive: {
    backgroundColor: "#EEF4FF",
  },

});