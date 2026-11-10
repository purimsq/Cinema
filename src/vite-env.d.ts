/// <reference types="vite/client" />

interface ElectronAPI {
  isElectron: boolean;
  platform: string;
  minimize: () => void;
  maximize: () => void;
  close: () => void;
  toggleFullscreen: () => void;
  isMaximized?: () => Promise<boolean>;
  onMaximizedChange?: (callback: (isMax: boolean) => void) => () => void;
}

interface Window {
  electronAPI?: ElectronAPI;
}
