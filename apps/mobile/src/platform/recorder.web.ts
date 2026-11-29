export const recordingSupported = false;
export const useRecorder = (_id: string) => ({
  supported: false as const, recording: false, uri: null as string | null, error: '',
  start: async () => undefined, stop: async () => undefined, play: () => undefined,
});
