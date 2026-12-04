import AppShell from './AppShell';
import { TRADER_SECTIONS } from './menuConfig';

export default function TraderLayout() {
  return <AppShell panelName="Trader Panel" sections={TRADER_SECTIONS} />;
}