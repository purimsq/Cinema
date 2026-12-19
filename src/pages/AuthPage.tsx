import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ChevronRight,
  ShieldCheck,
  Check,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Play,
  Film,
  Zap,
  Heart,
  ArrowLeft,
  X,
  Loader2,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { otpService } from '../services/otpService';
import { accountService } from '../services/accountService';
import { CinemaSpinner } from '../components/CinemaSpinner';
import { InCardSuccessLoader } from '../components/InCardSuccessLoader';
import authBgImg from '../assets/auth-bg.png';
import logoImg from '../assets/logo.png';

// Noticeable High-Contrast Crimson & White Spinner with Neon Ambient Core
const NoticeableSpinner: React.FC<{ text?: string }> = ({ text = 'Verifying Passcode...' }) => (
  <div className="flex items-center justify-center gap-2.5 py-0.5">
    <div className="relative w-5 h-5 flex items-center justify-center shrink-0">
      <svg
        className="w-full h-full animate-spin"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ animationDuration: '0.65s' }}
      >
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="rgba(255, 255, 255, 0.25)"
          strokeWidth="2.75"
        />
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="#ff2a37"
          strokeWidth="3.25"
          strokeLinecap="round"
          strokeDasharray="40 18"
          className="drop-shadow-[0_0_8px_rgba(255,42,55,1)]"
        />
      </svg>
      <div className="absolute inset-0 rounded-full bg-red-600/40 blur-[4px] animate-pulse" />
    </div>
    <span className="text-white text-xs sm:text-sm font-bold tracking-wide animate-pulse drop-shadow-md">
      {text}
    </span>
  </div>
);

// Strict RFC 5322 regex for email validation
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

type AuthViewMode =
  | 'signup'
  | 'login'
  | 'otp'
  | 'recovery'
  | 'recovery-otp'
  | 'reset-password';

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    authModalView,
    setAuthModalView,
    closeAuthModal,
    pendingEmail,
    pendingName,
    pendingPassword,
    setPendingSignup,
    clearPendingSignup,
    setUser,
    setSyncStatus,
  } = useAuthStore();

  // Mode state
  const [view, setView] = useState<AuthViewMode>(
    authModalView === 'login' ? 'login' : 'signup'
  );

  // Animation direction & shake trigger
  const [animDirection, setAnimDirection] = useState<'in' | 'in-left'>('in');
  const [isShaking, setIsShaking] = useState(false);

  // Smooth post-login / post-signup transition screen state
  const [successTransition, setSuccessTransition] = useState<{
    active: boolean;
    title: string;
    subtitle: string;
    userToSet?: any;
  } | null>(null);
  const [isPageRollingOut, setIsPageRollingOut] = useState(false);

  // Form Fields
  const [username, setUsername] = useState(pendingName || '');
  const [email, setEmail] = useState(pendingEmail || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Recovery Password Reset Fields
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Email availability check state: 'idle' | 'checking' | 'available' | 'taken'
  const [emailAvailability, setEmailAvailability] = useState<
    'idle' | 'checking' | 'available' | 'taken'
  >('idle');

  // Touch tracking for live feedback
  const [touched, setTouched] = useState<{
    username?: boolean;
    email?: boolean;
    password?: boolean;
    newPassword?: boolean;
  }>({});

  // 6-digit OTP code state
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // UI States
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Sync internal view with store view
  useEffect(() => {
    if (authModalView) {
      if (authModalView === 'otp' && !pendingEmail) {
        setView('login');
      } else {
        setView(authModalView);
      }
    }
  }, [authModalView, pendingEmail]);

  // Resend countdown timer
  useEffect(() => {
    let timer: any;
    if (resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Auto-focus first box in OTP views
  useEffect(() => {
    if (view === 'otp' || view === 'recovery-otp') {
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 150);
    }
  }, [view]);

  // Telegram-style card shake on error
  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 420);
  };

  // Switch View with direction-aware sliding animation
  const switchView = (
    target: AuthViewMode,
    direction: 'in' | 'in-left' = 'in'
  ) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setAnimDirection(direction);
    setView(target);
    if (target === 'login' || target === 'signup' || target === 'recovery' || target === 'otp') {
      setAuthModalView(target);
    }
  };

  // Real-time Validations
  const isUsernameValid = useMemo(() => username.trim().length >= 3, [username]);
  const isEmailValid = useMemo(() => EMAIL_REGEX.test(email.trim()), [email]);

  // Real-time Email Availability Check (Debounced 300ms)
  useEffect(() => {
    const clean = email.trim().toLowerCase();
    if (!clean || !EMAIL_REGEX.test(clean)) {
      setEmailAvailability('idle');
      return;
    }

    setEmailAvailability('checking');
    const timer = setTimeout(async () => {
      try {
        const isTaken = await accountService.isEmailRegistered(clean);
        setEmailAvailability(isTaken ? 'taken' : 'available');
      } catch (e) {
        setEmailAvailability('idle');
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [email]);

  // Password Strength Evaluation
  const passwordChecks = useMemo(() => {
    const targetPass = view === 'reset-password' ? newPassword : password;
    const hasLength = targetPass.length >= 8;
    const hasUpper = /[A-Z]/.test(targetPass);
    const hasNumber = /[0-9]/.test(targetPass);
    const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(targetPass);

    let score = 0;
    if (hasLength) score += 1;
    if (hasUpper) score += 1;
    if (hasNumber) score += 1;
    if (hasSpecial) score += 1;

    let label = 'Weak';
    let colorClass = 'bg-red-600';
    if (score === 2) {
      label = 'Fair';
      colorClass = 'bg-amber-500';
    } else if (score === 3) {
      label = 'Good';
      colorClass = 'bg-emerald-500';
    } else if (score === 4) {
      label = 'Strong';
      colorClass = 'bg-emerald-400';
    }

    return {
      hasLength,
      hasUpper,
      hasNumber,
      hasSpecial,
      score,
      label,
      colorClass,
      isValid: hasLength && score >= 2,
    };
  }, [password, newPassword, view]);

  // Sign up activation rule: only activates when ALL checks pass & email is NOT taken!
  const canSubmitSignup = useMemo(() => {
    return (
      isUsernameValid &&
      isEmailValid &&
      emailAvailability === 'available' &&
      passwordChecks.isValid
    );
  }, [isUsernameValid, isEmailValid, emailAvailability, passwordChecks.isValid]);

  // Ref to hold user to commit upon transition completion
  const userToSetRef = useRef<any>(null);

  // Handle transition completion to load homescreen
  const handleTransitionComplete = () => {
    setIsPageRollingOut(true);
    setTimeout(() => {
      const targetUser = userToSetRef.current || successTransition?.userToSet;
      try {
        sessionStorage.removeItem('cinema_auth_transitioning');
      } catch (e) {}

      if (targetUser) {
        setUser(targetUser);
        setSyncStatus('synced');
      }
      clearPendingSignup();
      closeAuthModal();
      navigate('/', { replace: true });
    }, 450);
  };

  // Handle Login submission
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMessage('Please enter both your email and password.');
      triggerShake();
      return;
    }

    setIsLoading(true);
    try {
      const cinemaUser = await accountService.loginUser(cleanEmail, password);
      userToSetRef.current = cinemaUser;
      try {
        sessionStorage.setItem('cinema_auth_transitioning', 'true');
      } catch (e) {}
      setSuccessTransition({
        active: true,
        title: 'Sign In Successful',
        subtitle: `Welcome back, ${cinemaUser.displayName || 'Cinema Member'}! Loading homescreen...`,
        userToSet: cinemaUser,
      });
    } catch (err: any) {
      console.error('[Login Error]', err);
      triggerShake();
      setErrorMessage(err.message || 'Incorrect email or password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Sign-Up OTP dispatch
  const handleSendSignupOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    setTouched({ username: true, email: true, password: true });

    if (emailAvailability === 'taken') {
      setErrorMessage('This email is already taken. Please sign in or use another email.');
      triggerShake();
      return;
    }

    if (!canSubmitSignup) {
      setErrorMessage('Please complete all field requirements before proceeding.');
      triggerShake();
      return;
    }

    setIsLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanUsername = username.trim();

      const sendResult = await otpService.sendOtp(cleanEmail, 'signup', cleanUsername);
      if (!sendResult.success) {
        throw new Error(sendResult.error || 'Failed to dispatch verification passcode.');
      }

      setPendingSignup({
        email: cleanEmail,
        name: cleanUsername,
        password,
      });

      setResendCooldown(60);
      setOtpDigits(['', '', '', '', '', '']);
      switchView('otp', 'in');
    } catch (err: any) {
      console.error('[Signup OTP Error]', err);
      triggerShake();
      setErrorMessage(err.message || 'Could not send verification passcode. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle OTP digit typing
  const handleOtpDigitChange = (index: number, val: string) => {
    const single = val.replace(/\D/g, '').slice(-1);
    const newDigits = [...otpDigits];
    newDigits[index] = single;
    setOtpDigits(newDigits);

    if (single && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  // Handle paste of full 6-digit OTP code
  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;

    const digits = pasted.split('');
    const newDigits = [...otpDigits];
    digits.forEach((d, idx) => {
      if (idx < 6) newDigits[idx] = d;
    });
    setOtpDigits(newDigits);
    const nextIdx = Math.min(digits.length, 5);
    otpInputRefs.current[nextIdx]?.focus();
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace') {
      if (!otpDigits[index] && index > 0) {
        otpInputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const enteredOtp = otpDigits.join('').replace(/\D/g, '');
      if (enteredOtp.length === 6) {
        if (view === 'otp') {
          handleVerifyOtp(e);
        } else if (view === 'recovery-otp') {
          handleVerifyRecoveryOtp(e);
        }
      }
    }
  };

  // Handle OTP Verification & Account Creation
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const enteredOtp = otpDigits.join('').replace(/\D/g, '');
    if (enteredOtp.length !== 6) {
      setErrorMessage('Please enter the full 6-digit verification passcode.');
      triggerShake();
      return;
    }

    setIsLoading(true);
    try {
      const activeEmail = (
        pendingEmail ||
        email ||
        otpService.getPendingEmail() ||
        ''
      ).trim().toLowerCase();
      const activeName = (pendingName || username || '').trim();
      const activePass = pendingPassword || password;

      if (!activeEmail) {
        setErrorMessage('Session expired. Please re-enter your email.');
        switchView('signup', 'in-left');
        setIsLoading(false);
        return;
      }

      // 1. Verify Passcode locally
      const verification = otpService.verifyOtp(activeEmail, enteredOtp);
      if (!verification.valid) {
        setErrorMessage(verification.error || 'Invalid or expired verification passcode.');
        triggerShake();
        setIsLoading(false);
        return;
      }

      // 2. Register account via AccountService (also dispatches Welcome Email)
      const cinemaUser = await accountService.registerUser(
        activeEmail,
        activePass,
        activeName
      );

      // 3. Smooth Transition with SVG Tick & Homescreen Loader
      userToSetRef.current = cinemaUser;
      try {
        sessionStorage.setItem('cinema_auth_transitioning', 'true');
      } catch (e) {}
      setSuccessTransition({
        active: true,
        title: 'Account Verified!',
        subtitle: `Welcome to Cinema, ${cinemaUser.displayName}! Loading homescreen...`,
        userToSet: cinemaUser,
      });
    } catch (err: any) {
      console.error('[OTP Verify Error]', err);
      triggerShake();
      setErrorMessage(err.message || 'Failed to complete registration.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Resend Passcode (Sign up)
  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setErrorMessage(null);
    setIsLoading(true);
    try {
      const activeEmail = pendingEmail || email.trim();
      const activeName = pendingName || username.trim();
      const res = await otpService.sendOtp(activeEmail, 'signup', activeName);
      if (!res.success) throw new Error(res.error);
      setResendCooldown(60);
      setSuccessMessage('A fresh 6-digit passcode has been sent to your email.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to resend passcode.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Step 1: Send Recovery Passcode (Forgot Password)
  const handleSendRecoveryOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const clean = recoveryEmail.trim().toLowerCase();
    if (!clean || !EMAIL_REGEX.test(clean)) {
      setErrorMessage('Please enter a valid email address.');
      triggerShake();
      return;
    }

    setIsLoading(true);
    try {
      const res = await otpService.sendOtp(clean, 'recovery');
      if (!res.success) throw new Error(res.error);

      setResendCooldown(60);
      setOtpDigits(['', '', '', '', '', '']);
      switchView('recovery-otp', 'in');
    } catch (err: any) {
      console.error('[Recovery OTP Error]', err);
      triggerShake();
      setErrorMessage(err.message || 'Failed to send recovery passcode.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Step 2: Verify Recovery Passcode
  const handleVerifyRecoveryOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const enteredOtp = otpDigits.join('');
    if (enteredOtp.length !== 6) {
      setErrorMessage('Please enter the full 6-digit recovery passcode.');
      triggerShake();
      return;
    }

    setIsLoading(true);
    try {
      const verification = otpService.verifyOtp(recoveryEmail.trim(), enteredOtp);
      if (!verification.valid) {
        setErrorMessage(verification.error || 'Invalid or expired recovery passcode.');
        triggerShake();
        setIsLoading(false);
        return;
      }

      // Verified! Proceed to password reset step
      switchView('reset-password', 'in');
    } catch (err: any) {
      setErrorMessage('Verification error. Please request a new passcode.');
      triggerShake();
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Step 3: Set New Password & Sign In
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!passwordChecks.isValid) {
      setErrorMessage('Password must be at least 8 characters long with uppercase and numbers.');
      triggerShake();
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setErrorMessage('Passwords do not match.');
      triggerShake();
      return;
    }

    setIsLoading(true);
    try {
      const cinemaUser = await accountService.resetPassword(
        recoveryEmail.trim(),
        newPassword
      );

      userToSetRef.current = cinemaUser;
      try {
        sessionStorage.setItem('cinema_auth_transitioning', 'true');
      } catch (e) {}
      setSuccessTransition({
        active: true,
        title: 'Password Updated!',
        subtitle: 'Sign in confirmed. Loading homescreen...',
        userToSet: cinemaUser,
      });
    } catch (err: any) {
      console.error('[Reset Password Error]', err);
      triggerShake();
      setErrorMessage(err.message || 'Failed to reset password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={`relative h-screen max-h-screen w-full flex flex-col justify-between overflow-x-hidden overflow-y-auto lg:overflow-hidden bg-[#000000] select-none font-sans animate-page-roll-in transition-all duration-700 ease-out ${
        isPageRollingOut ? 'opacity-0 scale-[1.03] filter blur-sm pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* 4K Cinematic Background (Compact & Perfectly Fitted for all devices) */}
      <div className="fixed inset-0 z-0 bg-[#000000] flex items-center justify-center overflow-hidden pointer-events-none">
        <img
          src={authBgImg}
          alt="Cinema Background"
          className="w-full h-full max-w-[1920px] max-h-screen object-contain object-center select-none"
        />
        {/* Soft edge blend so on any device/ratio it seamlessly fades into pitch black */}
        <div className="absolute inset-0 bg-radial from-transparent via-transparent to-black/50 pointer-events-none" />
      </div>

      {/* ======================================================== */}
      {/* COMPACT TOP NAVIGATION BAR                               */}
      {/* ======================================================== */}
      <header className="relative z-20 w-full px-6 sm:px-12 py-3.5 sm:py-4 flex items-center justify-between">
        {/* Brand Logo & Name (Top Left) */}
        <div className="flex items-center gap-2.5">
          <div className="relative w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center">
            <img
              src={logoImg}
              alt="Cinema Logo"
              className="w-full h-full object-contain drop-shadow-[0_0_14px_rgba(229,9,20,0.9)]"
            />
          </div>
          <span className="text-xl sm:text-2xl font-black tracking-tight text-white font-sans drop-shadow-md">
            Cinema
          </span>
        </div>

        {/* Top Right Navigation Switcher (Moved lower & shifted to the left) */}
        <div className="flex items-center gap-2.5 mt-6 sm:mt-8 mr-6 sm:mr-8">
          {view === 'signup' ? (
            <>
              <span className="hidden sm:inline text-xs text-zinc-400 font-medium">
                Already have an account?
              </span>
              <button
                onClick={() => switchView('login', 'in-left')}
                className="px-3.5 py-1.5 rounded-full border border-red-500/30 bg-zinc-900/70 hover:bg-red-600/20 text-white text-xs font-semibold transition-all duration-200 flex items-center gap-1.5 cursor-pointer hover:border-red-500 shadow-md active:scale-95"
              >
                <span>Sign In</span>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
              </button>
            </>
          ) : (
            <>
              <span className="hidden sm:inline text-xs text-zinc-400 font-medium">
                Don't have an account?
              </span>
              <button
                onClick={() => switchView('signup', 'in')}
                className="px-3.5 py-1.5 rounded-full border border-red-500/30 bg-zinc-900/70 hover:bg-red-600/20 text-white text-xs font-semibold transition-all duration-200 flex items-center gap-1.5 cursor-pointer hover:border-red-500 shadow-md active:scale-95"
              >
                <span>Sign Up</span>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
              </button>
            </>
          )}
        </div>
      </header>

      {/* ======================================================== */}
      {/* MAIN TWO-COLUMN SPLIT CONTAINER (Screen-Fitted)          */}
      {/* ======================================================== */}
      <main className="relative z-10 w-full max-w-[1360px] mx-auto px-6 sm:px-12 lg:px-14 py-1 sm:py-2 flex-1 flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 xl:gap-16 items-center w-full">
          {/* ---------------------------------------------------- */}
          {/* LEFT COLUMN: HERO HEADLINE & FEATURE BADGES           */}
          {/* ---------------------------------------------------- */}
          <div className="lg:col-span-7 flex flex-col justify-center text-left relative">
            {/* Subtle localized dark backing glow */}
            <div className="absolute -left-12 -top-10 w-[550px] h-[450px] bg-black/45 blur-[90px] rounded-full pointer-events-none -z-10" />

            {/* Stream • Discover • Enjoy Badge Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/75 border border-red-500/50 text-[11px] sm:text-xs font-bold text-zinc-200 mb-3 sm:mb-4 shadow-[0_0_20px_rgba(229,9,20,0.35)] backdrop-blur-xl self-start">
              <Play className="w-3 h-3 fill-red-600 text-red-600 drop-shadow-[0_0_8px_rgba(229,9,20,0.8)]" />
              <span>Stream &bull; Discover &bull; Enjoy</span>
            </div>

            {/* Massive Hero Title with Syne Cinematic Font */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black font-syne text-white tracking-tight leading-[1.0] mb-2 text-shadow-cinematic">
              Welcome to <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#ff2a37] via-[#e50914] to-[#ff4757] drop-shadow-[0_0_45px_rgba(229,9,20,0.9)] text-shadow-crimson block mt-1">
                Cinema
              </span>
            </h1>

            {/* Subtitle with High-Contrast Text Shadows */}
            <p className="text-zinc-200 text-xs sm:text-sm lg:text-[15px] font-medium mb-4 sm:mb-6 max-w-lg leading-relaxed text-shadow-cinematic">
              Your ultimate destination for movies.
              <br />
              Dive into endless entertainment.
            </p>

            {/* 3 Premium Feature Badges with High-Contrast Frosted Backings */}
            <div className="flex flex-wrap items-center gap-3.5 sm:gap-4 pt-3 border-t border-white/10">
              <div className="flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-black/75 border border-white/15 backdrop-blur-2xl shadow-[0_8px_25px_rgba(0,0,0,0.85)] hover:border-red-500/50 hover:bg-black/90 transition-all duration-200 hover:scale-[1.02]">
                <div className="p-2 rounded-xl bg-gradient-to-br from-red-600/30 to-red-950/60 border border-red-500/40 text-red-500 shadow-[0_0_15px_rgba(229,9,20,0.4)]">
                  <Film className="w-4 h-4 text-red-400 drop-shadow-[0_0_6px_rgba(229,9,20,0.8)]" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white tracking-tight drop-shadow-[0_1px_3px_rgba(0,0,0,1)]">
                    Discover
                  </div>
                  <div className="text-[10px] text-zinc-300 font-medium">New Movies</div>
                </div>
              </div>

              <div className="flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-black/75 border border-white/15 backdrop-blur-2xl shadow-[0_8px_25px_rgba(0,0,0,0.85)] hover:border-red-500/50 hover:bg-black/90 transition-all duration-200 hover:scale-[1.02]">
                <div className="p-2 rounded-xl bg-gradient-to-br from-red-600/30 to-red-950/60 border border-red-500/40 text-red-500 shadow-[0_0_15px_rgba(229,9,20,0.4)]">
                  <Zap className="w-4 h-4 fill-red-400 text-red-400 drop-shadow-[0_0_8px_rgba(229,9,20,0.8)]" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white tracking-tight drop-shadow-[0_1px_3px_rgba(0,0,0,1)]">
                    Watch
                  </div>
                  <div className="text-[10px] text-zinc-300 font-medium">Instantly</div>
                </div>
              </div>

              <div className="flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-black/75 border border-white/15 backdrop-blur-2xl shadow-[0_8px_25px_rgba(0,0,0,0.85)] hover:border-red-500/50 hover:bg-black/90 transition-all duration-200 hover:scale-[1.02]">
                <div className="p-2 rounded-xl bg-gradient-to-br from-red-600/30 to-red-950/60 border border-red-500/40 text-red-500 shadow-[0_0_15px_rgba(229,9,20,0.4)]">
                  <Heart className="w-4 h-4 fill-red-400 text-red-400 drop-shadow-[0_0_8px_rgba(229,9,20,0.8)]" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white tracking-tight drop-shadow-[0_1px_3px_rgba(0,0,0,1)]">
                    Save Your
                  </div>
                  <div className="text-[10px] text-zinc-300 font-medium">Favorites</div>
                </div>
              </div>
            </div>
          </div>

          {/* ---------------------------------------------------- */}
          {/* RIGHT COLUMN: AUTHENTICATION FLOATING CARD            */}
          {/* ---------------------------------------------------- */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end w-full lg:pr-2">
            <div
              className={`relative w-full max-w-[380px] ml-auto bg-[#0d0d14]/92 border border-red-500/30 backdrop-blur-2xl rounded-[28px] p-5 sm:p-6 shadow-[0_25px_70px_rgba(0,0,0,0.92),0_0_40px_rgba(229,9,20,0.18)] overflow-hidden transition-all duration-300 ${
                isShaking ? 'animate-telegram-shake' : ''
              } ${
                animDirection === 'in' ? 'animate-telegram-in' : 'animate-telegram-in-left'
              }`}
              key={successTransition?.active ? 'success' : view}
            >
              {successTransition?.active ? (
                <InCardSuccessLoader
                  title={successTransition.title}
                  subtitle={successTransition.subtitle}
                  durationMs={3000}
                  onComplete={handleTransitionComplete}
                />
              ) : (
                <>
                  {/* Center Circular Dragon Logo Badge */}
              <div className="flex flex-col items-center text-center mb-4">
                <div className="relative w-11 h-11 rounded-full bg-red-950/40 border border-red-500/40 flex items-center justify-center mb-2 shadow-[0_0_20px_rgba(229,9,20,0.45)]">
                  <img
                    src={logoImg}
                    alt="Cinema Logo"
                    className="w-7 h-7 object-contain drop-shadow-[0_0_8px_rgba(229,9,20,0.9)]"
                  />
                </div>

                <h2 className="text-xl sm:text-2xl font-black text-white font-sans tracking-tight">
                  {view === 'signup' && 'Create Account'}
                  {view === 'login' && 'Welcome Back'}
                  {view === 'otp' && 'Verify Passcode'}
                  {view === 'recovery' && 'Recover Account'}
                  {view === 'recovery-otp' && 'Verify Passcode'}
                  {view === 'reset-password' && 'New Password'}
                </h2>

                <p className="text-[11px] text-zinc-400 mt-0.5 max-w-xs">
                  {view === 'signup' && 'Join Cinema and start your journey'}
                  {view === 'login' && 'Sign in to Cinema and resume streaming'}
                  {view === 'otp' && `Enter the 6-digit code sent to ${pendingEmail || email}`}
                  {view === 'recovery' && 'Enter your email to receive a recovery passcode'}
                  {view === 'recovery-otp' && `Enter the 6-digit code sent to ${recoveryEmail}`}
                  {view === 'reset-password' && 'Enter your new password to regain access'}
                </p>
              </div>

              {/* Alert Feedback Messages */}
              {errorMessage && (
                <div className="mb-3 p-2.5 rounded-xl bg-red-950/70 border border-red-500/40 text-red-200 text-[11px] flex items-start gap-2 animate-fade-in">
                  <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                  <span className="leading-snug">{errorMessage}</span>
                </div>
              )}

              {successMessage && (
                <div className="mb-3 p-2.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-[11px] flex items-start gap-2 animate-fade-in">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="leading-snug">{successMessage}</span>
                </div>
              )}

              {/* ================================================== */}
              {/* CARD FORM 1: SIGN UP WITH REAL-TIME EMAIL AVAILABILITY */}
              {/* ================================================== */}
              {view === 'signup' && (
                <form onSubmit={handleSendSignupOtp} className="space-y-2.5">
                  {/* Username Field */}
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        setTouched((prev) => ({ ...prev, username: true }));
                      }}
                      onBlur={() => setTouched((prev) => ({ ...prev, username: true }))}
                      placeholder="Username"
                      required
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#13131b]/95 border text-white text-xs sm:text-sm placeholder-zinc-500 focus:outline-none transition-all duration-200 ${
                        touched.username
                          ? isUsernameValid
                            ? 'border-emerald-500/50 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30'
                            : 'border-amber-500/50 focus:border-amber-500'
                          : 'border-white/10 hover:border-white/20 focus:border-red-600 focus:ring-1 focus:ring-red-600/40'
                      }`}
                    />
                    {touched.username && isUsernameValid && (
                      <Check className="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-emerald-400" />
                    )}
                  </div>

                  {/* Email Address Field with Live Availability Check */}
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setTouched((prev) => ({ ...prev, email: true }));
                      }}
                      onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                      placeholder="Email Address"
                      required
                      className={`w-full pl-10 pr-24 py-2.5 rounded-xl bg-[#13131b]/95 border text-white text-xs sm:text-sm placeholder-zinc-500 focus:outline-none transition-all duration-200 ${
                        emailAvailability === 'taken'
                          ? 'border-red-500/70 focus:border-red-500 focus:ring-1 focus:ring-red-500/30'
                          : emailAvailability === 'available'
                          ? 'border-emerald-500/50 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30'
                          : 'border-white/10 hover:border-white/20 focus:border-red-600 focus:ring-1 focus:ring-red-600/40'
                      }`}
                    />

                    {/* Real-time Availability Pill Indicator */}
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
                      {emailAvailability === 'checking' && (
                        <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                          <Loader2 className="w-3 h-3 animate-spin text-zinc-400" />
                          <span>Checking...</span>
                        </span>
                      )}
                      {emailAvailability === 'available' && (
                        <span className="text-[11px] text-emerald-400 font-bold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Available</span>
                        </span>
                      )}
                      {emailAvailability === 'taken' && (
                        <span className="text-[11px] text-red-400 font-bold flex items-center gap-1 animate-pulse">
                          <X className="w-3.5 h-3.5 text-red-400" />
                          <span>Taken</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Password Field */}
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setTouched((prev) => ({ ...prev, password: true }));
                      }}
                      placeholder="Password"
                      required
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#13131b]/95 border border-white/10 hover:border-white/20 text-white text-xs sm:text-sm placeholder-zinc-500 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600/40 transition-all duration-200"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Password Strength Real-Time Guide */}
                  {password.length > 0 && (
                    <div className="pt-0.5 space-y-1 animate-fade-in">
                      <div className="grid grid-cols-4 gap-1 h-1">
                        {[1, 2, 3, 4].map((step) => (
                          <div
                            key={step}
                            className={`h-full rounded-full transition-all duration-300 ${
                              passwordChecks.score >= step
                                ? passwordChecks.colorClass
                                : 'bg-zinc-800'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-zinc-400 px-0.5">
                        <span>Strength: {passwordChecks.label}</span>
                        <span>{passwordChecks.hasLength ? '✓ 8+ chars' : 'Min 8 chars'}</span>
                      </div>
                    </div>
                  )}

                  {/* Primary Crimson Submit Button (Activates ONLY when available & valid!) */}
                  <button
                    type="submit"
                    disabled={isLoading || !canSubmitSignup}
                    className="w-full py-2.5 sm:py-3 rounded-xl bg-gradient-to-r from-red-700 via-red-600 to-red-700 hover:from-red-600 hover:to-red-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-[0_4px_20px_rgba(229,9,20,0.45)] hover:shadow-[0_4px_30px_rgba(229,9,20,0.65)] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mt-2.5 active:scale-[0.98]"
                  >
                    {isLoading ? (
                      <CinemaSpinner size="sm" />
                    ) : (
                      <>
                        <span>Sign Up</span>
                        <ChevronRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  {/* Divider 'or' */}
                  <div className="relative my-2.5 text-center">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-white/10" />
                    </div>
                    <span className="relative px-2.5 bg-[#0d0d14] text-[10px] text-zinc-500 font-medium">
                      or
                    </span>
                  </div>

                  {/* Social Buttons */}
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage('Google Authentication activates with custom production domain.');
                        triggerShake();
                      }}
                      className="w-full py-2 px-3.5 rounded-xl bg-[#14141c] hover:bg-[#1a1a24] border border-white/10 hover:border-white/20 text-white text-[11px] font-semibold flex items-center justify-center gap-2 transition cursor-pointer active:scale-[0.98]"
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                        />
                      </svg>
                      <span>Continue with Google</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage('GitHub Authentication activates with custom production domain.');
                        triggerShake();
                      }}
                      className="w-full py-2 px-3.5 rounded-xl bg-[#14141c] hover:bg-[#1a1a24] border border-white/10 hover:border-white/20 text-white text-[11px] font-semibold flex items-center justify-center gap-2 transition cursor-pointer active:scale-[0.98]"
                    >
                      <svg className="w-3.5 h-3.5 fill-white" viewBox="0 0 24 24">
                        <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                      </svg>
                      <span>Continue with GitHub</span>
                    </button>
                  </div>

                  {/* Terms & Privacy Footer Note */}
                  <p className="pt-1.5 text-center text-[9px] text-zinc-500 leading-tight">
                    By signing up, you agree to our{' '}
                    <span className="text-red-500 hover:underline cursor-pointer">
                      Terms of Service
                    </span>{' '}
                    and{' '}
                    <span className="text-red-500 hover:underline cursor-pointer">
                      Privacy Policy
                    </span>
                    .
                  </p>
                </form>
              )}

              {/* ================================================== */}
              {/* CARD FORM 2: SIGN IN                               */}
              {/* ================================================== */}
              {view === 'login' && (
                <form onSubmit={handleLogin} className="space-y-3">
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email Address"
                      required
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#13131b]/95 border border-white/10 hover:border-white/20 text-white text-xs sm:text-sm placeholder-zinc-500 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600/40 transition-all duration-200"
                    />
                  </div>

                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
                      required
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#13131b]/95 border border-white/10 hover:border-white/20 text-white text-xs sm:text-sm placeholder-zinc-500 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600/40 transition-all duration-200"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setRecoveryEmail(email);
                        switchView('recovery', 'in');
                      }}
                      className="text-[11px] text-zinc-400 hover:text-red-400 transition cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-2.5 sm:py-3 rounded-xl bg-gradient-to-r from-red-700 via-red-600 to-red-700 hover:from-red-600 hover:to-red-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-[0_4px_20px_rgba(229,9,20,0.45)] hover:shadow-[0_4px_30px_rgba(229,9,20,0.65)] transition-all cursor-pointer disabled:opacity-50 mt-1 active:scale-[0.98]"
                  >
                    {isLoading ? (
                      <CinemaSpinner size="sm" />
                    ) : (
                      <>
                        <span>Sign In</span>
                        <ChevronRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <div className="pt-3 text-center border-t border-white/5 text-[11px] text-zinc-400">
                    New to Cinema?{' '}
                    <button
                      type="button"
                      onClick={() => switchView('signup', 'in-left')}
                      className="text-red-500 font-bold hover:underline cursor-pointer ml-1"
                    >
                      Create account
                    </button>
                  </div>
                </form>
              )}

              {/* ================================================== */}
              {/* CARD FORM 3: OTP PASSCODE (SIGN UP)               */}
              {/* ================================================== */}
              {view === 'otp' && (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="p-2.5 rounded-xl bg-zinc-900/60 border border-white/5 text-center">
                    <p className="text-[11px] text-zinc-300">
                      Dispatched 6-digit passcode to:
                    </p>
                    <p className="text-xs font-bold text-white mt-0.5">{pendingEmail || email}</p>
                  </div>

                  <div className="flex items-center justify-center gap-1.5 sm:gap-2 py-1">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpInputRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={1}
                        value={digit}
                        onPaste={handleOtpPaste}
                        onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        className="w-10 h-12 sm:w-11 sm:h-14 text-center text-lg sm:text-xl font-mono font-black rounded-xl bg-[#13131b]/95 border-2 border-white/15 focus:border-red-600 focus:ring-2 focus:ring-red-600/30 text-white focus:outline-none transition shadow-inner"
                      />
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || otpDigits.join('').replace(/\D/g, '').length !== 6}
                    className="w-full py-2.5 sm:py-3 rounded-xl bg-black border-2 border-red-600 hover:border-red-500 hover:bg-zinc-950 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(229,9,20,0.35)] hover:shadow-[0_0_30px_rgba(229,9,20,0.65)] transition-all cursor-pointer disabled:opacity-40 disabled:border-zinc-700 disabled:hover:border-zinc-700 disabled:hover:bg-black disabled:cursor-not-allowed active:scale-[0.98]"
                  >
                    {isLoading ? (
                      <NoticeableSpinner text="Verifying Passcode..." />
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4 text-red-500 drop-shadow-[0_0_6px_rgba(229,9,20,0.8)]" />
                        <span>Verify & Enter Cinema</span>
                        <ChevronRight className="w-4 h-4 text-zinc-400" />
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1 border-t border-white/5">
                    <button
                      type="button"
                      onClick={() => switchView('signup', 'in-left')}
                      className="hover:text-white transition flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-3 h-3" />
                      <span>Change Email</span>
                    </button>

                    <button
                      type="button"
                      disabled={resendCooldown > 0 || isLoading}
                      onClick={handleResendOtp}
                      className="text-red-400 hover:text-red-300 font-semibold disabled:text-zinc-600 transition cursor-pointer"
                    >
                      {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                    </button>
                  </div>
                </form>
              )}

              {/* ================================================== */}
              {/* CARD FORM 4: FORGOT PASSWORD (STEP 1: ENTER EMAIL) */}
              {/* ================================================== */}
              {view === 'recovery' && (
                <form onSubmit={handleSendRecoveryOtp} className="space-y-3">
                  <div className="p-2.5 rounded-xl bg-zinc-900/60 border border-white/5 text-[11px] text-zinc-300 flex items-start gap-2">
                    <KeyRound className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <span className="leading-snug">
                      Enter your account email. We will send you a 6-digit recovery passcode to
                      reset your password.
                    </span>
                  </div>

                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                    <input
                      type="email"
                      value={recoveryEmail}
                      onChange={(e) => setRecoveryEmail(e.target.value)}
                      placeholder="Account Email Address"
                      required
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#13131b]/95 border border-white/10 hover:border-white/20 text-white text-xs sm:text-sm placeholder-zinc-500 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600/40 transition-all duration-200"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || !recoveryEmail.trim()}
                    className="w-full py-2.5 sm:py-3 rounded-xl bg-gradient-to-r from-red-700 via-red-600 to-red-700 hover:from-red-600 hover:to-red-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-[0_4px_20px_rgba(229,9,20,0.45)] hover:shadow-[0_4px_30px_rgba(229,9,20,0.65)] transition-all cursor-pointer disabled:opacity-50 active:scale-[0.98]"
                  >
                    {isLoading ? (
                      <CinemaSpinner size="sm" />
                    ) : (
                      <>
                        <RotateCcw className="w-4 h-4" />
                        <span>Send Recovery Passcode</span>
                        <ChevronRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <div className="pt-2 text-center border-t border-white/5 text-[11px] text-zinc-400">
                    Remembered password?{' '}
                    <button
                      type="button"
                      onClick={() => switchView('login', 'in-left')}
                      className="text-red-500 font-bold hover:underline cursor-pointer ml-1"
                    >
                      Back to Sign in
                    </button>
                  </div>
                </form>
              )}

              {/* ================================================== */}
              {/* CARD FORM 5: FORGOT PASSWORD (STEP 2: OTP PASSCODE)*/}
              {/* ================================================== */}
              {view === 'recovery-otp' && (
                <form onSubmit={handleVerifyRecoveryOtp} className="space-y-4">
                  <div className="p-2.5 rounded-xl bg-zinc-900/60 border border-white/5 text-center">
                    <p className="text-[11px] text-zinc-300">
                      Dispatched recovery passcode to:
                    </p>
                    <p className="text-xs font-bold text-white mt-0.5">{recoveryEmail}</p>
                  </div>

                  <div className="flex items-center justify-center gap-1.5 sm:gap-2 py-1">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpInputRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={1}
                        value={digit}
                        onPaste={handleOtpPaste}
                        onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        className="w-10 h-12 sm:w-11 sm:h-14 text-center text-lg sm:text-xl font-mono font-black rounded-xl bg-[#13131b]/95 border-2 border-white/15 focus:border-red-600 focus:ring-2 focus:ring-red-600/30 text-white focus:outline-none transition shadow-inner"
                      />
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || otpDigits.join('').replace(/\D/g, '').length !== 6}
                    className="w-full py-2.5 sm:py-3 rounded-xl bg-black border-2 border-red-600 hover:border-red-500 hover:bg-zinc-950 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(229,9,20,0.35)] hover:shadow-[0_0_30px_rgba(229,9,20,0.65)] transition-all cursor-pointer disabled:opacity-40 disabled:border-zinc-700 disabled:hover:border-zinc-700 disabled:hover:bg-black disabled:cursor-not-allowed active:scale-[0.98]"
                  >
                    {isLoading ? (
                      <NoticeableSpinner text="Verifying Identity..." />
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4 text-red-500 drop-shadow-[0_0_6px_rgba(229,9,20,0.8)]" />
                        <span>Verify Identity</span>
                        <ChevronRight className="w-4 h-4 text-zinc-400" />
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1 border-t border-white/5">
                    <button
                      type="button"
                      onClick={() => switchView('recovery', 'in-left')}
                      className="hover:text-white transition flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-3 h-3" />
                      <span>Change Email</span>
                    </button>

                    <button
                      type="button"
                      disabled={resendCooldown > 0 || isLoading}
                      onClick={async () => {
                        if (resendCooldown > 0 || isLoading) return;
                        setErrorMessage(null);
                        setSuccessMessage(null);
                        setIsLoading(true);
                        try {
                          const res = await otpService.sendOtp(recoveryEmail.trim(), 'recovery');
                          if (!res.success) {
                            throw new Error(res.error || 'Failed to resend recovery passcode.');
                          }
                          setResendCooldown(60);
                          setSuccessMessage('Recovery code resent to your email.');
                        } catch (err: any) {
                          triggerShake();
                          setErrorMessage(err?.message || 'Failed to resend recovery code.');
                        } finally {
                          setIsLoading(false);
                        }
                      }}
                      className="text-red-400 hover:text-red-300 font-semibold disabled:text-zinc-600 transition cursor-pointer"
                    >
                      {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                    </button>
                  </div>
                </form>
              )}

              {/* ================================================== */}
              {/* CARD FORM 6: FORGOT PASSWORD (STEP 3: NEW PASSWORD)*/}
              {/* ================================================== */}
              {view === 'reset-password' && (
                <form onSubmit={handleResetPassword} className="space-y-3">
                  <div className="p-2.5 rounded-xl bg-zinc-900/60 border border-white/5 text-[11px] text-zinc-300 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span className="leading-snug">
                      Identity verified for <strong className="text-white">{recoveryEmail}</strong>.
                      Create your new password below.
                    </span>
                  </div>

                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        setTouched((prev) => ({ ...prev, newPassword: true }));
                      }}
                      placeholder="New Password (min 8 chars)"
                      required
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#13131b]/95 border border-white/10 hover:border-white/20 text-white text-xs sm:text-sm placeholder-zinc-500 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600/40 transition-all duration-200"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {newPassword.length > 0 && (
                    <div className="pt-0.5 space-y-1 animate-fade-in">
                      <div className="grid grid-cols-4 gap-1 h-1">
                        {[1, 2, 3, 4].map((step) => (
                          <div
                            key={step}
                            className={`h-full rounded-full transition-all duration-300 ${
                              passwordChecks.score >= step
                                ? passwordChecks.colorClass
                                : 'bg-zinc-800'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-zinc-400 px-0.5">
                        <span>Strength: {passwordChecks.label}</span>
                        <span>{passwordChecks.hasLength ? '✓ 8+ chars' : 'Min 8 chars'}</span>
                      </div>
                    </div>
                  )}

                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Confirm New Password"
                      required
                      className={`w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#13131b]/95 border text-white text-xs sm:text-sm placeholder-zinc-500 focus:outline-none transition-all duration-200 ${
                        confirmNewPassword && confirmNewPassword === newPassword
                          ? 'border-emerald-500/50 focus:border-emerald-500'
                          : 'border-white/10 hover:border-white/20 focus:border-red-600'
                      }`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={
                      isLoading ||
                      !passwordChecks.isValid ||
                      newPassword !== confirmNewPassword
                    }
                    className="w-full py-2.5 sm:py-3 rounded-xl bg-gradient-to-r from-red-700 via-red-600 to-red-700 hover:from-red-600 hover:to-red-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-[0_4px_20px_rgba(229,9,20,0.45)] hover:shadow-[0_4px_30px_rgba(229,9,20,0.65)] transition-all cursor-pointer disabled:opacity-50 mt-1 active:scale-[0.98]"
                  >
                    {isLoading ? (
                      <CinemaSpinner size="sm" />
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Save Password & Enter Cinema</span>
                        <ChevronRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Compact Footer Line */}
      <footer className="relative z-10 w-full py-2 text-center text-[10px] text-zinc-500">
        Cinema Streaming Engine &bull; Zero Popups &bull; Cloud Synchronized &bull; Support:{' '}
        <a href="mailto:primemonexa@gmail.com" className="text-zinc-400 hover:underline">
          primemonexa@gmail.com
        </a>
      </footer>
    </div>
  );
};
