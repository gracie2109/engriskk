import { hasChanges, parseV1, planImport, type ImportPlan } from '@lt90/data-access';
import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { useAppState, useDispatch } from '../../state/AppProvider';

export const useImport = () => {
  const current = useAppState((s) => s);
  const dispatch = useDispatch();
  const [text, setText] = useState('');
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const preview = (source: string) => {
    setDone(false);
    const parsed = parseV1(source);
    if (!parsed.ok) {
      setPlan(null);
      setMessage(parsed.message);
      return;
    }
    const p = planImport(current, parsed.data);
    setPlan(p);
    setMessage(hasChanges(p) ? null : 'Không có gì mới để nhập: dữ liệu này đã có trên máy.');
  };

  const pickFile = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain'], copyToCacheDirectory: true });
    const uri = res.assets?.[0]?.uri;
    if (res.canceled || !uri) return;
    try {
      const body = await (await fetch(uri)).text();
      setText(body);
      preview(body);
    } catch {
      setMessage('Không đọc được tệp này. Hãy dán nội dung vào ô bên dưới.');
    }
  };

  const apply = () => {
    if (!plan) return;
    dispatch({ type: 'state/replace', state: plan.next });
    setDone(true);
    setPlan(null);
    setText('');
  };

  return { text, setText, plan, message, done, preview: () => preview(text), pickFile, apply };
};
