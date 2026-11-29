import { useRouter } from 'expo-router';
import { Button } from './Button';

export const BackButton = ({ label = '‹ Quay lại' }: { label?: string }) => {
  const router = useRouter();
  return <Button label={label} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />;
};
