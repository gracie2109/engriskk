import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioPlayer, useAudioRecorder } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { useState } from 'react';

export const recordingSupported = true;
const KEEP = 30;

const dir = (): Directory => {
  const d = new Directory(Paths.document, 'recordings');
  if (!d.exists) d.create();
  return d;
};

/** Keeps only the newest KEEP recordings on the device. Nothing is uploaded. */
const prune = () => {
  const files = dir().list().filter((f): f is File => f instanceof File);
  files.sort((a, b) => (b.modificationTime ?? 0) - (a.modificationTime ?? 0));
  for (const f of files.slice(KEEP)) f.delete();
};

export const useRecorder = (id: string) => {
  const rec = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, setRecording] = useState(false);
  const [uri, setUri] = useState<string | null>(null);
  const [error, setError] = useState('');
  const player = useAudioPlayer(uri);

  const start = async () => {
    setError('');
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) { setError('Chưa được cấp quyền micro.'); return; }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await rec.prepareToRecordAsync();
    rec.record();
    setRecording(true);
  };
  const stop = async () => {
    await rec.stop();
    setRecording(false);
    if (!rec.uri) return;
    const dest = new File(dir(), `${id}-${Date.now()}.m4a`);
    new File(rec.uri).copy(dest);
    prune();
    setUri(dest.uri);
  };
  return { supported: true, recording, uri, error, start, stop, play: () => { player.seekTo(0); player.play(); } };
};
