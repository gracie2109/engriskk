/** Async key-value store (AsyncStorage on native, localStorage wrapper on web). Passed in, never imported. */
export type KeyValueStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};
