import AppShell from './AppShell';
import { SUPER_ADMIN_SECTIONS } from './menuConfig';

export default function SuperAdminLayout() {
  return <AppShell panelName="Super Admin Panel" sections={SUPER_ADMIN_SECTIONS} />;
}