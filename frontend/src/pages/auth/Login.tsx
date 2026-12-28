import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { loginAccount, sendOtp, verifyOtp } from '../../services/api';
import {
  Phone,
  Lock,
  KeyRound,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  UserPlus,
  Globe,
  CloudRain,
  Info,
} from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(useLocation().search);
  const isRegisteredSuccess = searchParams.get('registered') === 'true';
  const defaultRoleParam = searchParams.get('role') === 'researcher' ? 'researcher' : 'farmer';

  const { lang, setLang, location, setSession } = useApp();

  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpStep, setOtpStep] = useState<'phone' | 'code'>('phone');
  const [otpRole, setOtpRole] = useState<'farmer' | 'researcher'>(defaultRoleParam);
  const [demoHint, setDemoHint] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const prefill = localStorage.getItem('mm_prefill_phone');
    if (prefill) {
      setIdentifier(prefill);
      setPhone(prefill);
    }
  }, []);

  const redirectForRole = (role: string) => {
    navigate(role === 'researcher' || role === 'admin' ? '/researcher' : '/dashboard');
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await loginAccount(identifier.trim(), password);
      setSession(res.user, res.access_token, res.refresh_token);
      redirectForRole(res.user?.role || 'farmer');
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Invalid mobile/email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await sendOtp(phone.trim());
      setOtpStep('code');
      setDemoHint(`Prototype Demo OTP: ${res.test_otp} (no real SMS sent)`);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Demo OTP is unavailable. Please use password sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const name = localStorage.getItem('mm_prefill_name') || (otpRole === 'researcher' ? 'Researcher' : 'Kisan User');
      const res = await verifyOtp(phone.trim(), otp.trim(), name, location.id || 1, otpRole);
      setSession(res.user, res.access_token, res.refresh_token);
      redirectForRole(res.user?.role || otpRole);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Invalid OTP code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen mm-hero-surface flex flex-col justify-center items-center py-12 px-4 relative">
      <div className="absolute top-5 left-5 right-5 max-w-6xl mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="bg-[#174B37] p-2 rounded-xl">
            <CloudRain className="h-4 w-4 text-white" />
          </div>
          <span className="text-base font-extrabold text-[#14241D]">Monsoon Mitra</span>
        </Link>
        <button
          onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white border border-[#E1E8E2] text-[#14241D] cursor-pointer"
        >
          <Globe className="h-3.5 w-3.5 text-[#3478B9]" />
          <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
        </button>
      </div>

      <div className="max-w-md w-full mm-card p-8 rounded-2xl space-y-5">
        <div className="text-center space-y-1">
          <div className="inline-flex p-3 rounded-2xl bg-[#EAF4ED] text-[#174B37] border border-[#C8DECE] mb-1">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#14241D]">
            {lang === 'en' ? 'Sign In to Monsoon Mitra' : 'मानसून मित्र में लॉगिन करें'}
          </h1>
          <p className="text-xs text-[#61746A]">
            {lang === 'en'
              ? 'Secure access for Farmers and Researchers'
              : 'किसानों और शोधकर्ताओं के लिए सुरक्षित लॉगिन'}
          </p>
        </div>

        {/* Auth mode toggle */}
        <div className="grid grid-cols-2 bg-[#F0F4F1] p-1 rounded-xl border border-[#E1E8E2] text-xs font-bold">
          <button
            type="button"
            onClick={() => { setMode('password'); setError(null); }}
            className={`py-2 rounded-lg transition cursor-pointer ${
              mode === 'password' ? 'bg-white text-[#174B37] shadow-2xs' : 'text-[#61746A]'
            }`}
          >
            {lang === 'en' ? 'Password Login' : 'पासवर्ड लॉगिन'}
          </button>
          <button
            type="button"
            onClick={() => { setMode('otp'); setError(null); }}
            className={`py-2 rounded-lg transition cursor-pointer ${
              mode === 'otp' ? 'bg-white text-[#174B37] shadow-2xs' : 'text-[#61746A]'
            }`}
          >
            {lang === 'en' ? 'Demo OTP Mode' : 'डेमो OTP मोड'}
          </button>
        </div>

        {isRegisteredSuccess && (
          <div className="p-3 rounded-xl bg-[#EAF4ED] border border-[#C8DECE] text-[#174B37] text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
            <span>Registration completed. Please sign in to continue.</span>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] text-xs font-semibold">
            {error}
          </div>
        )}

        {mode === 'password' ? (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3B4F45] mb-1">
                {lang === 'en' ? 'Mobile Number or Email' : 'मोबाइल नंबर या ईमेल'}
              </label>
              <div className="relative">
                <Phone className="h-4 w-4 text-[#61746A] absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="9876543210 or name@org.in"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#F7F9F6] border border-[#C8D4CA] text-sm text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3B4F45] mb-1">
                {lang === 'en' ? 'Password' : 'पासवर्ड'}
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#61746A] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#F7F9F6] border border-[#C8D4CA] text-sm text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mm-btn-primary py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>{loading ? 'Signing in...' : lang === 'en' ? 'Sign In' : 'लॉगिन करें'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : otpStep === 'phone' ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div className="p-3 rounded-xl bg-[#EBF3FA] border border-[#C5DCEF] text-[#245A8E] text-xs flex items-start gap-2">
              <Info className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <span>Prototype OTP mode (server-validated code only). Disabled when production SMS auth is enforced.</span>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3B4F45] mb-1">
                {lang === 'en' ? 'Account Role' : 'खाते की भूमिका'}
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setOtpRole('farmer')}
                  className={`py-2 rounded-xl border cursor-pointer ${
                    otpRole === 'farmer' ? 'bg-[#EAF4ED] border-[#174B37] text-[#174B37]' : 'bg-white border-[#E1E8E2] text-[#61746A]'
                  }`}
                >
                  Farmer
                </button>
                <button
                  type="button"
                  onClick={() => setOtpRole('researcher')}
                  className={`py-2 rounded-xl border cursor-pointer ${
                    otpRole === 'researcher' ? 'bg-[#EBF3FA] border-[#3478B9] text-[#245A8E]' : 'bg-white border-[#E1E8E2] text-[#61746A]'
                  }`}
                >
                  Researcher
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3B4F45] mb-1">
                Mobile Number
              </label>
              <div className="relative">
                <Phone className="h-4 w-4 text-[#61746A] absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  required
                  maxLength={12}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="9876543210"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#F7F9F6] border border-[#C8D4CA] text-sm font-mono-num text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mm-btn-primary py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>{loading ? 'Requesting...' : 'Get Demo OTP'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            {demoHint && (
              <div className="p-3 rounded-xl bg-[#EAF4ED] border border-[#C8DECE] text-[#174B37] text-xs font-semibold">
                {demoHint}
              </div>
            )}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3B4F45] mb-1">
                6-Digit Verification Code
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-[#61746A] absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="772291"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#F7F9F6] border border-[#C8D4CA] text-base tracking-widest font-mono-num font-bold text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full mm-btn-primary py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>{loading ? 'Verifying...' : 'Verify & Sign In'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => { setOtpStep('phone'); setError(null); }}
              className="w-full text-xs text-[#61746A] hover:text-[#14241D] font-semibold cursor-pointer"
            >
              Change mobile number
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-[#E1E8E2] text-center text-xs text-[#61746A]">
          {lang === 'en' ? 'New to Monsoon Mitra?' : 'नया खाता बनाना है?'}{' '}
          <Link to="/register" className="text-[#174B37] font-bold hover:underline inline-flex items-center gap-1 ml-1">
            <UserPlus className="h-3 w-3" />
            <span>{lang === 'en' ? 'Create Account' : 'पंजीकरण करें'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
