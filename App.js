import { useFonts, DMSans_400Regular, DMSans_500Medium, DMSans_700Bold } from "@expo-google-fonts/dm-sans";
import { Fraunces_700Bold } from "@expo-google-fonts/fraunces";
import { NavigationContainer, createNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  LoginScreen,
  CreatePasswordScreen,
  SplashScreen,
} from "./src/screens/auth";
import { CreateScreen } from "./src/screens/create";
import { ApplyScreen, EventScreen } from "./src/screens/event";
import { GuideScreen } from "./src/screens/guide";
import { MainScreen } from "./src/screens/main";
import { EditProfileScreen, ProfileScreen } from "./src/screens/people";
import { ApplicantScreen, NotificationsScreen } from "./src/screens/work";
import { LoginApproval, VerifyScreen } from "./src/auth/screens";
import { AppProvider, useApp } from "./src/store";
import { colors } from "./src/theme";

const Stack = createNativeStackNavigator();
const navigationRef = createNavigationContainerRef();

function Approvals() {
  const { logout } = useApp();
  return (
    <LoginApproval
      onRevoked={() => {
        logout();
        navigationRef.reset({ index: 0, routes: [{ name: "Login" }] });
      }}
    />
  );
}

export default function App() {
  const [loaded] = useFonts({ DMSans_400Regular, DMSans_500Medium, DMSans_700Bold, Fraunces_700Bold });

  if (!loaded) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppProvider>
        <NavigationContainer ref={navigationRef}>
          <StatusBar style="dark" />
          <Stack.Navigator
            initialRouteName="Splash"
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
              animation: "fade",
            }}
          >
            <Stack.Screen name="Splash" component={SplashScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="CreatePassword" component={CreatePasswordScreen} />
            <Stack.Screen name="Verify" component={VerifyScreen} />
            <Stack.Screen name="Guide" component={GuideScreen} />
            <Stack.Screen name="Main" component={MainScreen} />
            <Stack.Screen name="Event" component={EventScreen} />
            <Stack.Screen name="Apply" component={ApplyScreen} />
            <Stack.Screen
              name="Notifications"
              component={NotificationsScreen}
            />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="EditProfile" component={EditProfileScreen} />
            <Stack.Screen name="Applicant" component={ApplicantScreen} />
            <Stack.Screen name="Create" component={CreateScreen} />
          </Stack.Navigator>
        </NavigationContainer>
        <Approvals />
      </AppProvider>
    </SafeAreaProvider>
  );
}
