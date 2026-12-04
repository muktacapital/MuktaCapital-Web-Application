import AppShell from './AppShell';
import { VIEWER_SECTIONS } from './menuConfig';

export default function ViewerLayout() {
  return <AppShell panelName="Viewer Panel" sections={VIEWER_SECTIONS} />;
}