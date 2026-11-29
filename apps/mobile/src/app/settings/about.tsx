import { BackButton, Card, Screen, Text } from '../../ui';

export default function AboutScreen() {
  return (
    <Screen>
      <BackButton />
      <Text variant="h1">Quyền riêng tư</Text>
      <Card>
        <Text variant="h2">Dữ liệu nào được lưu</Text>
        <Text>Tiến độ học: việc đã làm, câu đã trả lời, từ vựng, điểm thi thử. Không có dữ liệu vị trí, danh bạ hay ảnh.</Text>
      </Card>
      <Card>
        <Text variant="h2">Lưu ở đâu</Text>
        <Text>Mặc định chỉ trên máy bạn. Nếu bạn đăng nhập bằng email, dữ liệu học được đồng bộ lên Supabase (máy chủ ở Singapore) để dùng chung nhiều máy. Email chỉ dùng để đăng nhập.</Text>
      </Card>
      <Card>
        <Text variant="h2">Ghi âm</Text>
        <Text>Bản ghi nằm trên máy bạn, không tải lên. App giữ 30 bản mới nhất.</Text>
      </Card>
      <Card>
        <Text variant="h2">Bạn kiểm soát</Text>
        <Text>Bạn có thể xóa dữ liệu trên máy, hoặc xóa tài khoản và mọi dữ liệu trên máy chủ ngay trong app (Cài đặt, Tài khoản, Xóa tài khoản).</Text>
        <Text variant="small" muted>Không có quảng cáo, không bán dữ liệu, không theo dõi hành vi.</Text>
      </Card>
      <Card>
        <Text variant="h2">Giới thiệu</Text>
        <Text>Lộ Trình 90: dự án cá nhân giúp ôn TOEIC trong 90 ngày. Điểm ước lượng chỉ để tham khảo.</Text>
      </Card>
    </Screen>
  );
}
