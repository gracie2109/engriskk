import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useAccount } from '../../features/settings/useAccount';
import { BackButton, Button, Card, Pill, Screen, Text } from '../../ui';

export default function DeleteAccountScreen() {
  const a = useAccount();
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    const err = await a.deleteAccountNow();
    if (err) return setError(err);
    router.replace('/');
  };

  return (
    <Screen>
      <BackButton />
      <Text variant="h1">Xóa tài khoản</Text>
      <Card>
        {a.signedInAs ? (
          <>
            <Text>Tài khoản {a.signedInAs} và toàn bộ dữ liệu học trên máy chủ sẽ bị xóa vĩnh viễn. Dữ liệu trên máy này cũng bị xóa.</Text>
            <Pill label="Không thể hoàn tác" tone="bad" />
            {sure ? (
              <>
                <Button label="Xóa vĩnh viễn" variant="danger" onPress={run} disabled={a.busy} />
                <Button label="Hủy" onPress={() => setSure(false)} />
              </>
            ) : (
              <Button label="Tôi hiểu, tiếp tục" variant="danger" onPress={() => setSure(true)} />
            )}
            {error ? <Text variant="small" muted>{error}</Text> : null}
          </>
        ) : (
          <Text muted>Bạn chưa đăng nhập nên không có tài khoản để xóa. Muốn xóa dữ liệu trên máy này, vào Cài đặt, mục Dữ liệu.</Text>
        )}
      </Card>
    </Screen>
  );
}
