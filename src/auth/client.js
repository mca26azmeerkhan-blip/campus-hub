import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { SUPABASE_KEY, SUPABASE_URL } from '../config';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

async function deviceId() {
  let id = await AsyncStorage.getItem('campushub.device');
  if (!id) {
    id = Crypto.randomUUID();
    await AsyncStorage.setItem('campushub.device', id);
  }
  return id;
}

async function pushToken() {
  if (Platform.OS === 'web') return null;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', { name: 'Sign-in alerts', importance: Notifications.AndroidImportance.HIGH });
    }
    const { granted } = await Notifications.requestPermissionsAsync();
    if (!granted) return null;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch {
    return null; // Push is optional: the email and in-app prompt still work.
  }
}

export async function device(action, extra = {}) {
  const body = { action, deviceId: await deviceId(), ...extra };
  const { data, error } = await supabase.functions.invoke('device', { body });
  if (error) return { error: 'Could not reach the server. Check your connection and try again.' };
  return data;
}

export async function checkDevice() {
  return device('check', { name: Device.deviceName || Device.modelName || 'Web browser', pushToken: await pushToken() });
}
