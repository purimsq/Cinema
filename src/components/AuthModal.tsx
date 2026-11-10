import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Tv,
} from 'lucide-react';
import { useAuthStore, AuthModalView } from '../store/useAuthStore';
import {
  auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
} from '../services/firebase';
import logoImg from '../assets/logo.png';
import { otpService } from '../services/otpService';
import { cloudSync } from '../services/cloudSync';
import { useCinemaStore } from '../store/useCinemaStore';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    authModalView,
    closeAuthModal,
    setAuthModalView,
    pendingEmail,
    pendingName,
    pendingPassword,
    setPendingSignup,
    clearPendingSignup,
    setUser,
    setSyncStatus,
  } = useAuthStore();

  // Local Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // OTP inputs (6 individual boxes)
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Pre-fill email/name if already in pending state
  useEffect(() => {
    if (isAuthModalOpen) {
      setErrorMessage(null);
      setSuccessMessage(null);
      if (pendingEmail) setEmail(pendingEmail);
      if (pendingName) setName(pendingName);
    }
  }, [isAuthModalOpen, authModalView, pendingEmail, pendingName]);

  // Resend cooldown timer
  useEffect(() => {
    let timer: any;
    if (resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Focus first OTP input when view switches to 'otp'
  useEffect(() => {
    if (authModalView === 'otp') {
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 100);
    }
  }, [authModalView]);

  if (!isAuthModalOpen) return null;

  // Handle Login submission
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMessage('Please enter both your email and password.');
      return;
    }

    setIsLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const fbUser = userCredential.user;

      const cinemaUser = {
        uid: fbUser.uid,
        email: fbUser.email,
        displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Cinema Member',
        photoURL:
          fbUser.photoURL ||
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80',
        lastLoginAt: new Date().toISOString(),
      };

      setUser(cinemaUser);
      setSyncStatus('syncing');

      // Sync Firestore Watchlist and Continue Watching with local store
      const syncResult = await cloudSync.syncOnLogin(fbUser.uid, cinemaUser);
      setSyncStatus('synced');

      setSuccessMessage(
        `Welcome back! Synced ${syncResult.watchlistCount} saved titles & watch history.`
      );

      setTimeout(() => {
        closeAuthModal();
      }, 900);
    } catch (err: any) {
      console.error('[Login Error]', err);
      let msg = 'Failed to sign in. Please verify your credentials.';
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        msg = 'Incorrect email or password. You can recover your account below.';
      } else if (err.code === 'auth/too-many-requests') {
        msg = 'Too many failed login attempts. Please wait a moment or reset your password.';
      } else if (err.code === 'auth/network-request-failed') {
        msg = 'Network connection error. Please check your internet.';
      }
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Initiate Signup (Validate & Send OTP)
  const handleSendSignupOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanEmail = email.trim();
    const cleanName = name.trim();

    if (!cleanEmail) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      // Send 6-digit confirmation code via SMTP
      const sendResult = await otpService.sendOtp(cleanEmail, 'signup', cleanName);
      if (!sendResult.success) {
        throw new Error(sendResult.error || 'Failed to dispatch confirmation email.');
      }

      // Save pending signup data
      setPendingSignup({
        email: cleanEmail,
        name: cleanName || cleanEmail.split('@')[0],
        password,
      });

      setResendCooldown(60);
      setOtpDigits(['', '', '', '', '', '']);
      setAuthModalView('otp');
    } catch (err: any) {
      console.error('[Signup OTP Error]', err);
      setErrorMessage(err.message || 'Could not send verification code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle OTP digit typing & auto advance
  const handleOtpDigitChange = (index: number, val: string) => {
    // If pasted multi-digit text
    if (val.length > 1) {
      const digits = val.replace(/\D/g, '').slice(0, 6).split('');
      const newDigits = [...otpDigits];
      digits.forEach((d, idx) => {
        if (idx < 6) newDigits[idx] = d;
      });
      setOtpDigits(newDigits);
      const nextIdx = Math.min(digits.length, 5);
      otpInputRefs.current[nextIdx]?.focus();
      return;
    }

    const single = val.replace(/\D/g, '');
    const newDigits = [...otpDigits];
    newDigits[index] = single;
    setOtpDigits(newDigits);

    // Auto advance to next box
    if (single && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  // Handle OTP Verification & Account Creation
  const handleVerifyOtpAndCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const enteredOtp = otpDigits.join('');
    if (enteredOtp.length !== 6) {
      setErrorMessage('Please enter the full 6-digit verification code.');
      return;
    }

    setIsLoading(true);
    try {
      // 1. Verify OTP code against session record
      const verification = otpService.verifyOtp(pendingEmail, enteredOtp);
      if (!verification.valid) {
        setErrorMessage(verification.error || 'Invalid verification code.');
        setIsLoading(false);
        return;
      }

      // 2. Register user in Firebase Authentication
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        pendingEmail,
        pendingPassword
      );

      const fbUser = userCredential.user;

      // 3. Set display name
      if (pendingName) {
        await updateProfile(fbUser, {
          displayName: pendingName,
        });
      }

      const cinemaUser = {
        uid: fbUser.uid,
        email: fbUser.email,
        displayName: pendingName || fbUser.email?.split('@')[0] || 'Cinema Member',
        photoURL:
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80',
        lastLoginAt: new Date().toISOString(),
      };

      setUser(cinemaUser);
      setSyncStatus('syncing');

      // 4. Initial cloud sync with current local watchlist & history
      await cloudSync.syncOnLogin(fbUser.uid, cinemaUser);
      setSyncStatus('synced');

      clearPendingSignup();
      setSuccessMessage('Account created and verified successfully! Welcome to Cinema.');

      setTimeout(() => {
        closeAuthModal();
      }, 1000);
    } catch (err: any) {
      console.error('[OTP Verification/Creation Error]', err);
      if (err.code === 'auth/email-already-in-use') {
        setErrorMessage(
          'An account with this email already exists. Please switch to Sign In.'
        );
      } else {
        setErrorMessage(err.message || 'Failed to complete registration.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || !pendingEmail) return;
    setErrorMessage(null);
    setIsLoading(true);
    try {
      const res = await otpService.sendOtp(pendingEmail, 'signup', pendingName);
      if (!res.success) throw new Error(res.error);
      setResendCooldown(60);
      setSuccessMessage('A fresh 6-digit code has been dispatched to your email.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to resend code.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Account Recovery / Password Reset
  const handleAccountRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMessage('Please enter your account email.');
      return;
    }

    setIsLoading(true);
    try {
      // Send Firebase password reset email + custom OTP notification
      await sendPasswordResetEmail(auth, cleanEmail);

      // Also send custom OTP recovery alert
      await otpService.sendOtp(cleanEmail, 'recovery');

      setSuccessMessage(
        `Account recovery instructions and password reset link have been sent to ${cleanEmail}. Please check your inbox and spam folder.`
      );
    } catch (err: any) {
      console.error('[Recovery Error]', err);
      if (err.code === 'auth/user-not-found') {
        setErrorMessage('No Cinema account found with this email address.');
      } else {
        setErrorMessage(err.message || 'Failed to initiate account recovery.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <div className="relative w-full max-w-md bg-[#0c0c12]/95 border border-white/10 rounded-3xl p-7 sm:p-8 shadow-[0_20px_70px_rgba(0,0,0,0.85)] text-white overflow-hidden">
        {/* Glow Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-red-600 to-transparent" />

        {/* Close Button */}
        <button
          onClick={closeAuthModal}
          className="absolute top-5 right-5 p-2 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          title="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Branding */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-red-600/10 border border-red-600/30 flex items-center justify-center mb-3 shadow-[0_0_20px_rgba(229,9,20,0.3)]">
            <img src={logoImg} alt="Cinema Logo" className="w-7 h-7 object-contain" />
          </div>

          <h2 className="text-2xl font-black tracking-tight text-white font-sans">
            {authModalView === 'login' && 'Sign in to Cinema'}
            {authModalView === 'signup' && 'Create Cinema Account'}
            {authModalView === 'otp' && 'Verify Your Email'}
            {authModalView === 'recovery' && 'Account Recovery'}
          </h2>

          <p className="text-xs text-zinc-400 mt-1 max-w-xs leading-relaxed">
            {authModalView === 'login' &&
              'Sync your Watchlist, continue watching history, and settings across all your devices.'}
            {authModalView === 'signup' &&
              'Join Cinema to unlock cloud synchronization, cross-device playback, and account recovery.'}
            {authModalView === 'otp' && (
              <>
                We sent a 6-digit confirmation code to{' '}
                <span className="text-white font-bold">{pendingEmail}</span>
              </>
            )}
            {authModalView === 'recovery' &&
              'Enter your email to recover your account and restore your saved library.'}
          </p>
        </div>

        {/* Alert Notifications */}
        {errorMessage && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs flex items-start gap-2.5 animate-fade-in">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span className="leading-snug">{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-5 p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs flex items-start gap-2.5 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span className="leading-snug">{successMessage}</span>
          </div>
        )}

        {/* VIEW 1: LOGIN */}
        {authModalView === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-900/80 border border-white/10 text-white text-sm placeholder-zinc-500 focus:outline-none focus:border-red-600 transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-zinc-300">Password</label>
                <button
                  type="button"
                  onClick={() => setAuthModalView('recovery')}
                  className="text-[11px] text-red-400 hover:text-red-300 transition cursor-pointer"
                >
                  Forgot / Recover?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-zinc-900/80 border border-white/10 text-white text-sm placeholder-zinc-500 focus:outline-none focus:border-red-600 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl btn-cinema-red text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer hover:shadow-[0_0_20px_rgba(229,9,20,0.5)] disabled:opacity-50 mt-2"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="pt-4 text-center border-t border-white/5 text-xs text-zinc-400">
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => setAuthModalView('signup')}
                className="text-red-500 font-bold hover:underline cursor-pointer ml-1"
              >
                Sign up free
              </button>
            </div>
          </form>
        )}

        {/* VIEW 2: SIGN UP */}
        {authModalView === 'signup' && (
          <form onSubmit={handleSendSignupOtp} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Display Name (Optional)
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. CinemaFan"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-900/80 border border-white/10 text-white text-sm placeholder-zinc-500 focus:outline-none focus:border-red-600 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-900/80 border border-white/10 text-white text-sm placeholder-zinc-500 focus:outline-none focus:border-red-600 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  required
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-zinc-900/80 border border-white/10 text-white text-sm placeholder-zinc-500 focus:outline-none focus:border-red-600 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-900/80 border border-white/10 text-white text-sm placeholder-zinc-500 focus:outline-none focus:border-red-600 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl btn-cinema-red text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer hover:shadow-[0_0_20px_rgba(229,9,20,0.5)] disabled:opacity-50 mt-3"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Send Confirmation OTP</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="pt-4 text-center border-t border-white/5 text-xs text-zinc-400">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setAuthModalView('login')}
                className="text-red-500 font-bold hover:underline cursor-pointer ml-1"
              >
                Sign in
              </button>
            </div>
          </form>
        )}

        {/* VIEW 3: OTP VERIFICATION */}
        {authModalView === 'otp' && (
          <form onSubmit={handleVerifyOtpAndCreateAccount} className="space-y-5">
            {/* 6-digit boxes */}
            <div className="flex items-center justify-center gap-2.5 sm:gap-3 py-2">
              {otpDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpInputRefs.current[idx] = el;
                  }}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  className="w-11 h-14 sm:w-12 sm:h-16 text-center text-xl sm:text-2xl font-mono font-black rounded-xl bg-zinc-900/90 border-2 border-white/15 focus:border-red-600 focus:ring-2 focus:ring-red-600/30 text-white focus:outline-none transition shadow-inner"
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={isLoading || otpDigits.join('').length !== 6}
              className="w-full py-3 rounded-xl btn-cinema-red text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer hover:shadow-[0_0_20px_rgba(229,9,20,0.5)] disabled:opacity-50"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verify Code & Complete Setup</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-xs text-zinc-400 pt-2 border-t border-white/5">
              <button
                type="button"
                onClick={() => setAuthModalView('signup')}
                className="hover:text-white transition cursor-pointer"
              >
                ← Change Email
              </button>

              <button
                type="button"
                disabled={resendCooldown > 0 || isLoading}
                onClick={handleResendOtp}
                className="text-red-400 hover:text-red-300 font-semibold disabled:text-zinc-600 transition cursor-pointer"
              >
                {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend code'}
              </button>
            </div>
          </form>
        )}

        {/* VIEW 4: RECOVERY */}
        {authModalView === 'recovery' && (
          <form onSubmit={handleAccountRecovery} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-red-950/20 border border-red-900/30 text-xs text-zinc-300 flex items-start gap-2.5">
              <KeyRound className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>
                Account recovery will reset your access credentials and immediately restore your
                saved Watchlist and Continue Watching progress stored in the cloud.
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-zinc-900/80 border border-white/10 text-white text-sm placeholder-zinc-500 focus:outline-none focus:border-red-600 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl btn-cinema-red text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer hover:shadow-[0_0_20px_rgba(229,9,20,0.5)] disabled:opacity-50 mt-2"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <RotateCcw className="w-4 h-4" />
                  <span>Send Recovery Instructions</span>
                </>
              )}
            </button>

            <div className="pt-4 text-center border-t border-white/5 text-xs text-zinc-400">
              Remember your password?{' '}
              <button
                type="button"
                onClick={() => setAuthModalView('login')}
                className="text-red-500 font-bold hover:underline cursor-pointer ml-1"
              >
                Back to Sign in
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
