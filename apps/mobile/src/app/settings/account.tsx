import { useRouter } from 'expo-router';
import { TextInput, View } from 'react-native';
import { useAccount } from '../../features/settings/useAccount';
import { useTheme } from '../../theme/ThemeProvider';
import { font, radius } from '../../theme/tokens';
import { BackButton, Button, Card, Screen, Text } from '../../ui';

export default function AccountScreen() {
  const a = useAccount();
  const router = useRouter();
  const { colors } = useTheme();
  const input = { borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 12, color: colors.fg, fontFamily: font.regular, fontSize: 16, backgroundColor: colors.surface2, minHeight: 44 };

  if (!a.enabled) {
    return (
      <Screen>
        <BackButton />
        <Text variant="h1">Tài khoản</Text>
        <Card>
          <Text>Bản này chưa nối với máy chủ nên dữ liệu chỉ lưu trên máy này.</Text>
          <Text variant="small" muted>Khi có cấu hình Supabase (EXPO_PUBLIC_SUPABASE_URL và EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY), bạn đăng nhập bằng email để đồng bộ giữa các máy.</Text>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <BackButton />
      <Text variant="h1">Tài khoản</Text>

      {a.choice === 'merge-or-discard' ? (
        <Card>
          <Text variant="h2">Tài khoản này đã có dữ liệu</Text>
          <Text muted>Bạn muốn làm gì với dữ liệu đang có trên máy này?</Text>
          <Button label="Gộp dữ liệu trên máy vào tài khoản" variant="primary" onPress={() => a.resolve('merge')} />
          <Button label="Bỏ dữ liệu trên máy, dùng dữ liệu tài khoản" variant="danger" onPress={() => a.resolve('discard-local')} />
        </Card>
      ) : a.choice === 'switch-account' ? (
        <Card>
          <Text variant="h2">Đổi sang tài khoản khác?</Text>
          <Text muted>Máy này đang giữ dữ liệu của tài khoản khác. Đổi tài khoản sẽ xóa dữ liệu trên máy rồi tải dữ liệu của tài khoản mới.</Text>
          <Button label="Xóa dữ liệu trên máy và đổi" variant="danger" onPress={() => a.resolve('discard-local')} />
          <Button label="Đăng xuất" onPress={a.signOut} />
        </Card>
      ) : a.signedInAs ? (
        <Card>
          <Text>Đã đăng nhập: {a.signedInAs}</Text>
          <Text variant="small" muted>
            {a.lastReport ? `Lần đồng bộ gần nhất: ${a.lastReport.status === 'ok' ? 'xong' : 'chưa được (mất mạng?)'}.` : 'Chưa đồng bộ lần nào trong phiên này.'} Đang chờ gửi: {a.pending} mục.
          </Text>
          {a.rejected > 0 ? <Text variant="small" style={{ color: colors.bad }}>{a.rejected} mục không đồng bộ được.</Text> : null}
          <Button label="Đồng bộ ngay" variant="primary" onPress={a.syncNow} disabled={a.busy} />
          <Button label="Đăng xuất (xóa dữ liệu trên máy này)" onPress={a.signOut} />
          <Button label="Xóa tài khoản" variant="danger" onPress={() => router.push('/settings/delete-account')} />
        </Card>
      ) : (
        <Card>
          <Text muted>Đăng nhập bằng email để dùng chung dữ liệu giữa điện thoại và máy tính. Không cần mật khẩu: app gửi mã 6 số.</Text>
          <TextInput accessibilityLabel="Email" value={a.email} onChangeText={a.setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" style={input} placeholder="ban@example.com" placeholderTextColor={colors.muted} />
          {a.step === 'email' ? (
            <Button label="Gửi mã" variant="primary" onPress={a.send} disabled={a.busy || a.email.trim().length < 5} />
          ) : (
            <View style={{ gap: 8 }}>
              <TextInput accessibilityLabel="Mã 6 số" value={a.code} onChangeText={a.setCode} keyboardType="number-pad" maxLength={8} style={input} placeholder="123456" placeholderTextColor={colors.muted} />
              <Button label="Đăng nhập" variant="primary" onPress={a.verify} disabled={a.busy || a.code.trim().length < 6} />
              <Button label={a.cooldown > 0 ? `Gửi lại mã sau ${a.cooldown} giây` : 'Gửi lại mã'} onPress={a.send} disabled={a.busy || a.cooldown > 0} />
            </View>
          )}
          {a.message ? <Text variant="small" muted>{a.message}</Text> : null}
        </Card>
      )}
    </Screen>
  );
}
