import { BUSINESS_READ_ONLY_SECTIONS } from '../../lib/menu';
import { useAuth } from '../../store/useAuth';
import AppShell from './AppShell';
import { SUPER_ADMIN_SECTIONS } from './menuConfig';

export default function SuperAdminLayout() {
  const { isSupportSession } = useAuth();

  // ⭐ YAHAN HAI MAIN LOGIC: Mode ke hisaab se Sections choose karo
  const sections = isSupportSession ? BUSINESS_READ_ONLY_SECTIONS : SUPER_ADMIN_SECTIONS;

  return <AppShell panelName="Super Admin Panel" sections={sections} />;
}
