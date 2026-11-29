import type { UserState } from '@lt90/core';

export const initialState = (): UserState => ({
  version: 2,
  profile: null,
  theme: 'auto',
  ttsRate: 1,
  xp: 0,
  act: {},
  xpBase: 0,
  own: {},
  others: {},
  stamps: {},
  done: {},
  attempts: [],
  wrong: {},
  srs: {},
  words: [],
  dict: {},
  speak: {},
  mocks: [],
});
