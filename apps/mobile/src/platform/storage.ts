import AsyncStorage from '@react-native-async-storage/async-storage';
import type { KeyValueStorage } from '@lt90/data-access';

export const appStorage: KeyValueStorage = {
  getItem: (k) => AsyncStorage.getItem(k),
  setItem: (k, v) => AsyncStorage.setItem(k, v),
  removeItem: (k) => AsyncStorage.removeItem(k),
};
