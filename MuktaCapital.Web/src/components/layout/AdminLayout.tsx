import AppShell from './AppShell';
import { ADMIN_SECTIONS } from './menuConfig';

export default function AdminLayout() {
  return <AppShell panelName="Admin Panel" sections={ADMIN_SECTIONS} />;
}