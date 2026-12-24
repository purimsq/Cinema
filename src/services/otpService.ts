export interface PendingOtpRecord {
  email: string;
  code: string;
  expiresAt: number;
  type: 'signup' | 'recovery';
  createdAt: number;
}

const STORAGE_KEY = 'cinema_pending_otp_v1';
const VERCEL_EMAIL_API_BASE = 'https://cinema-three-alpha.vercel.app';
const sentWelcomeEmails = new Set<string>();

export const otpService = {
  /**
   * Generates a secure 6-digit numeric OTP code
   */
  generateCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  /**
   * Retrieves any active pending email from storage
   */
  getPendingEmail(): string | null {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const record: PendingOtpRecord = JSON.parse(raw);
        return record.email || null;
      }
    } catch (e) {}
    return null;
  },

  /**
   * Sends an OTP verification email to the user
   */
  async sendOtp(
    email: string,
    type: 'signup' | 'recovery' = 'signup',
    name?: string
  ): Promise<{ success: boolean; error?: string }> {
    const cleanEmail = email.trim().toLowerCase();
    const code = this.generateCode();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    const record: PendingOtpRecord = {
      email: cleanEmail,
      code,
      expiresAt,
      type,
      createdAt: Date.now(),
    };

    try {
      // Save pending OTP record in session storage for verification
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(record));

      // 1. Direct native mailer if running in Electron desktop app
      if (typeof window !== 'undefined' && window.electronAPI?.sendOtpEmail) {
        try {
          const directResult = await window.electronAPI.sendOtpEmail({
            email: cleanEmail,
            otp: code,
            type,
            name: name?.trim(),
          });
          if (directResult && directResult.success) {
            return { success: true };
          }
          console.warn('[OTP Service] Native mailer fallback to Vercel API:', directResult?.error);
        } catch (nativeErr) {
          console.warn('[OTP Service] Native mailer failed, falling back to Vercel API:', nativeErr);
        }
      }

      // 2. Call the Vercel API endpoint for sending OTP email (web or desktop fallback)
      const res = await fetch(`${VERCEL_EMAIL_API_BASE}/api/send-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: cleanEmail,
          otp: code,
          type,
          name: name?.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        throw new Error(data.error || `HTTP ${res.status}: Failed to send code`);
      }

      return { success: true };
    } catch (err: any) {
      console.error('[OTP Service] Error sending code:', err);
      return {
        success: false,
        error:
          err?.message ||
          'Failed to send verification email. Please check your internet connection and try again.',
      };
    }
  },

  /**
   * Verifies an OTP code entered by the user
   */
  verifyOtp(
    email: string,
    inputCode: string
  ): { valid: boolean; error?: string } {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return {
          valid: false,
          error: 'No active verification code found. Please request a new code.',
        };
      }

      const record: PendingOtpRecord = JSON.parse(raw);
      const cleanEmail = email ? email.trim().toLowerCase() : record.email;
      const cleanInput = inputCode.trim();

      if (cleanEmail && record.email && record.email !== cleanEmail) {
        return {
          valid: false,
          error: `The code was sent to ${record.email}.`,
        };
      }

      if (Date.now() > record.expiresAt) {
        sessionStorage.removeItem(STORAGE_KEY);
        return {
          valid: false,
          error: 'The verification code has expired. Please request a new one.',
        };
      }

      if (record.code !== cleanInput) {
        return {
          valid: false,
          error: 'Incorrect verification code. Please check your inbox and try again.',
        };
      }

      // Valid OTP! Clear the record so it cannot be reused
      sessionStorage.removeItem(STORAGE_KEY);
      return { valid: true };
    } catch (err: any) {
      return {
        valid: false,
        error: 'Verification error. Please request a new code.',
      };
    }
  },

  /**
   * Clears any active OTP
   */
  clear(): void {
    sessionStorage.removeItem(STORAGE_KEY);
  },

  /**
   * Dispatches the Onboarding / Welcome email upon successful account registration
   */
  async sendWelcomeEmail(
    email: string,
    name?: string
  ): Promise<{ success: boolean; error?: string }> {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name?.trim();

    if (!cleanEmail) return { success: false, error: 'Email is required' };

    // Prevent duplicate welcome emails within the same session
    if (sentWelcomeEmails.has(cleanEmail)) {
      return { success: true };
    }
    sentWelcomeEmails.add(cleanEmail);

    // 1. Direct native mailer if running in Electron
    if (typeof window !== 'undefined' && window.electronAPI?.sendWelcomeEmail) {
      try {
        const directResult = await window.electronAPI.sendWelcomeEmail({
          email: cleanEmail,
          name: cleanName,
        });
        if (directResult && directResult.success) {
          return { success: true };
        }
      } catch (nativeErr) {
        console.warn('[Welcome Email Notice] Native mailer fallback to Vercel API:', nativeErr);
      }
    }

    // 2. Vercel API endpoint
    try {
      const res = await fetch(`${VERCEL_EMAIL_API_BASE}/api/send-welcome`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: cleanEmail,
          name: cleanName,
        }),
      });

      const data = await res.json().catch(() => ({}));
      return { success: res.ok && data.success !== false };
    } catch (err) {
      console.warn('[Welcome Email Notice] Failed to send onboarding welcome email:', err);
      return { success: false };
    }
  },

  /**
   * Sends a friend request acceptance or decline confirmation email
   */
  async sendFriendStatusEmail(payload: {
    toEmail: string;
    requesterName?: string;
    responderName: string;
    status: 'requested' | 'accepted' | 'declined';
  }): Promise<{ success: boolean }> {
    const cleanEmail = (payload.toEmail || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) return { success: false };

    const body = {
      toEmail: cleanEmail,
      requesterName: (payload.requesterName || '').trim(),
      responderName: (payload.responderName || 'Your friend').trim(),
      status: payload.status,
    };

    if (typeof window !== 'undefined' && window.electronAPI?.sendFriendStatusEmail) {
      try {
        const directResult = await window.electronAPI.sendFriendStatusEmail(body);
        if (directResult && directResult.success) {
          return { success: true };
        }
      } catch {
        // Fall through to Vercel endpoint
      }
    }

    try {
      const res = await fetch(`${VERCEL_EMAIL_API_BASE}/api/send-friend-status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      return { success: res.ok && data.success !== false };
    } catch {
      return { success: false };
    }
  },
};
