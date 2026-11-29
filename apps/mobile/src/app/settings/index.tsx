import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useState } from 'react';
import { useAppState, useDispatch } from '../../state/AppProvider';
import { useReminder } from '../../features/settings/useReminder';
import { BackButton, Button, Card, Pill, Screen, Text } from '../../ui';

export default function SettingsScreen() {
  const router = useRouter();
  const dispatch = useDispatch();
  const theme = useAppState((s) => s.theme);
  const profile = useAppState((s) => s.profile);
  const [confirm, setConfirm] = useState(false);
  const rem = useReminder();
  return (
    <Screen>
      <BackButton label="‹ Hôm nay" />
      <Text variant="h1">Cài đặt</Text>
      <Card>
        <Text variant="h2">Hồ sơ</Text>
        <Text muted>{profile ? `${profile.name || 'Bạn'} · mục tiêu ${profile.target} · ${profile.dailyMinutes / 60} giờ/ngày · bắt đầu ${profile.start}` : 'Chưa có hồ sơ'}</Text>
      </Card>
      <Card>
        <Text variant="h2">Giao diện</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {([['auto', 'Theo máy'], ['light', 'Sáng'], ['dark', 'Tối']] as const).map(([v, label]) => (
            <Button key={v} label={label} variant={theme === v ? 'primary' : 'secondary'} onPress={() => dispatch({ type: 'settings/set', theme: v })} />
          ))}
        </View>
      </Card>
      <Card>
        <Text variant="h2">Nhắc học mỗi ngày</Text>
        {rem.supported ? (
          <>
            <Button label={rem.pref.on ? `Đang bật lúc ${rem.pref.hour}:00. Bấm để tắt` : 'Bật nhắc học'} variant={rem.pref.on ? 'primary' : 'secondary'} onPress={rem.toggle} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button label="Sớm hơn 1 giờ" onPress={() => rem.setHour(rem.pref.hour - 1)} />
              <Button label="Muộn hơn 1 giờ" onPress={() => rem.setHour(rem.pref.hour + 1)} />
            </View>
            {rem.message ? <Text variant="small" muted>{rem.message}</Text> : null}
          </>
        ) : <Text muted>Nhắc học chỉ có trên bản cài trên điện thoại (Android/iOS).</Text>}
      </Card>
      <Card>
        <Text variant="h2">Dữ liệu</Text>
        <Button label="Tài khoản và đồng bộ" onPress={() => router.push('/settings/account')} />
        <Button label="Quyền riêng tư và giới thiệu" onPress={() => router.push('/settings/about')} />
        <Button label="Nhập dữ liệu từ web cũ" onPress={() => router.push('/settings/import')} />
        {confirm ? (
          <View style={{ gap: 8 }}>
            <Pill label="Không thể hoàn tác" tone="bad" />
            <Button label="Xóa hết dữ liệu trên máy này" variant="danger" onPress={() => { dispatch({ type: 'reset' }); setConfirm(false); router.replace('/'); }} />
            <Button label="Hủy" onPress={() => setConfirm(false)} />
          </View>
        ) : (
          <Button label="Xóa dữ liệu trên máy này" variant="danger" onPress={() => setConfirm(true)} />
        )}
      </Card>
    </Screen>
  );
}
