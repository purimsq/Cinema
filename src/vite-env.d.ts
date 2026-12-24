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
  sendOtpEmail?: (payload: { email: string; otp: string; type?: string; name?: string }) => Promise<{ success: boolean; error?: string }>;
  sendWelcomeEmail?: (payload: { email: string; name?: string }) => Promise<{ success: boolean; error?: string }>;
  sendFriendStatusEmail?: (payload: { toEmail: string; requesterName?: string; responderName: string; status: 'requested' | 'accepted' | 'declined' }) => Promise<{ success: boolean; error?: string }>;
}

interface Window {
  electronAPI?: ElectronAPI;
}
