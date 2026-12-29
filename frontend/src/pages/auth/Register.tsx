import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  fetchStates,
  fetchDistricts,
  fetchBlocks,
  fetchPanchayats,
  registerAccount,
} from '../../services/api';
import { detectDeviceLocation } from '../../services/geolocation';
import {
  Phone,
  User as UserIcon,
  Mail,
  Lock,
  MapPin,
  ArrowRight,
  CheckCircle2,
  LogIn,
  Globe,
  CloudRain,
  LocateFixed,
  Loader2,
} from 'lucide-react';

export default function Register() {
  const navigate = useNavigate();
  const { lang, setLang, setLocation, setSession } = useApp();
  const [step, setStep] = useState(1);

  const [role] = useState<'farmer' | 'researcher'>('farmer');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [states, setStates] = useState<string[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [blocks, setBlocks] = useState<string[]>([]);
  const [panchayats, setPanchayats] = useState<any[]>([]);

  const [selectedState, setSelectedState] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedBlock, setSelectedBlock] = useState('');
  const [selectedPanchayatObj, setSelectedPanchayatObj] = useState<any>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detectingGps, setDetectingGps] = useState(false);
  const [gpsNote, setGpsNote] = useState<string | null>(null);
  const pendingPanchayatIdRef = useRef<number | null>(null);

  useEffect(() => {
    fetchStates()
      .then((res: string[]) => {
        setStates(res || []);
        if (res?.length) setSelectedState((curr) => curr || res[0]);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedState) return;
    fetchDistricts(selectedState).then((res: string[]) => {
      setDistricts(res || []);
      setSelectedDistrict((curr) => (res?.includes(curr) ? curr : res?.[0] || ''));
    });
  }, [selectedState]);

  useEffect(() => {
    if (!selectedDistrict) return;
    fetchBlocks(selectedDistrict).then((res: string[]) => {
      setBlocks(res || []);
      setSelectedBlock((curr) => (res?.includes(curr) ? curr : res?.[0] || ''));
    });
  }, [selectedDistrict]);

  useEffect(() => {
    if (!selectedBlock) return;
    fetchPanchayats(selectedBlock).then((res: any[]) => {
      setPanchayats(res || []);
      const preferred = pendingPanchayatIdRef.current
        ? res?.find((p: any) => Number(p.id) === Number(pendingPanchayatIdRef.current))
        : null;
      setSelectedPanchayatObj(preferred || res?.[0] || null);
      pendingPanchayatIdRef.current = null;
    });
  }, [selectedBlock]);

  const handleUseGps = async () => {
    setDetectingGps(true);
    setError(null);
    setGpsNote(null);
    try {
      const { location: matched, distanceKm } = await detectDeviceLocation(lang);
      pendingPanchayatIdRef.current = matched.id;
      setSelectedState(matched.state);
      setSelectedDistrict(matched.district);
      setSelectedBlock(matched.block);
      setSelectedPanchayatObj({
        id: matched.id,
        name: matched.panchayat,
        block_id: matched.block_id,
        lat: matched.lat,
        lon: matched.lon,
      });
      setGpsNote(
        lang === 'en'
          ? `Detected: ${matched.block}, ${matched.district} (~${distanceKm} km away)`
          : `मिला: ${matched.block}, ${matched.district} (~${distanceKm} किमी दूर)`
      );
    } catch (err: any) {
      setError(err?.message || (lang === 'en' ? 'Could not detect location.' : 'लोकेशन नहीं मिल सकी।'));
    } finally {
      setDetectingGps(false);
    }
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    if (!/^\d{10,15}$/.test(phone.trim())) {
      setError('Enter a valid 10–15 digit mobile number.');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setError('Password must be 8+ characters and include letters and numbers.');
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const locId = selectedPanchayatObj?.id || 1;
      const res = await registerAccount({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        password,
        role,
        preferred_language: lang,
        location_id: locId,
      });

      if (selectedPanchayatObj) {
        setLocation({
          id: selectedPanchayatObj.id,
          state: selectedState,
          district: selectedDistrict,
          block: selectedBlock,
          panchayat: selectedPanchayatObj.name,
          block_id: selectedPanchayatObj.block_id,
          lat: selectedPanchayatObj.lat ?? 15.56,
          lon: selectedPanchayatObj.lon ?? 79.51,
        });
      }
      localStorage.setItem('mm_prefill_phone', phone.trim());
      localStorage.setItem('mm_prefill_name', name.trim());
      setSession(res.user, res.access_token, res.refresh_token);
      navigate(role === 'researcher' ? '/researcher' : '/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Could not create account. Check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen mm-hero-surface flex flex-col justify-center items-center py-12 px-4 relative">
      <div className="absolute top-5 left-5 right-5 max-w-6xl mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="bg-[#174B37] p-2">
            <CloudRain className="h-4 w-4 text-white" />
          </div>
          <span className="text-base font-extrabold text-[#14241D]">Monsoon Mitra</span>
        </Link>
        <button
          onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
          className="mm-btn-outline flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold cursor-pointer"
        >
          <Globe className="h-3.5 w-3.5 text-[#3478B9]" />
          <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
        </button>
      </div>

      <div className="max-w-md w-full mm-card p-8 rounded-2xl space-y-5">
        <div className="text-center space-y-1">
          <div className="inline-flex p-3 rounded-2xl bg-[#EAF4ED] text-[#174B37] border border-[#C8DECE] mb-1">
            <MapPin className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#14241D]">
            {step === 1
              ? lang === 'en' ? 'Create Your Account' : 'अपना खाता बनाएं'
              : lang === 'en' ? 'Select Your Block' : 'अपना ब्लॉक चुनें'}
          </h1>
          <p className="text-xs text-[#61746A]">
            {step === 1
              ? lang === 'en' ? 'Get local forecasts, alerts, and crop advice' : 'अपने क्षेत्र का पूर्वानुमान, चेतावनियाँ और सलाह पाएं'
              : lang === 'en' ? 'Choose your village or block for local weather' : 'स्थानीय मौसम के लिए अपना गाँव या ब्लॉक चुनें'}
          </p>
        </div>

        <div className="flex items-center justify-center gap-2">
          <div className={`h-1.5 rounded-full transition-all ${step === 1 ? 'w-8 bg-[#174B37]' : 'w-2 bg-[#C8D4CA]'}`} />
          <div className={`h-1.5 rounded-full transition-all ${step === 2 ? 'w-8 bg-[#174B37]' : 'w-2 bg-[#C8D4CA]'}`} />
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] text-xs font-semibold">
            {error}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleNext} className="space-y-3.5">

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#3B4F45] mb-1">Full Name</label>
              <div className="relative">
                <UserIcon className="h-4 w-4 text-[#61746A] absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ramesh Patel"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#F7F9F6] border border-[#C8D4CA] text-sm text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#3B4F45] mb-1">Mobile Number</label>
              <div className="relative">
                <Phone className="h-4 w-4 text-[#61746A] absolute left-3.5 top-3" />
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

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#3B4F45] mb-1">Email (optional)</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-[#61746A] absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#F7F9F6] border border-[#C8D4CA] text-sm text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#3B4F45] mb-1">Password (8+ chars, letters &amp; numbers)</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#61746A] absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create strong password"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#F7F9F6] border border-[#C8D4CA] text-sm text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full mm-btn-primary py-3 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Next: Select Location</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleComplete} className="space-y-3.5">
            <button
              type="button"
              onClick={handleUseGps}
              disabled={detectingGps}
              className="w-full mm-btn-secondary py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {detectingGps ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
              <span>
                {detectingGps
                  ? lang === 'en' ? 'Finding location...' : 'लोकेशन खोज रहे हैं...'
                  : lang === 'en' ? 'Use My Current Location' : 'मेरा वर्तमान स्थान चुनें'}
              </span>
            </button>
            {gpsNote && (
              <div className="p-2.5 bg-[#EAF4ED] border border-[#C8DECE] text-[#174B37] text-xs font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0" />
                <span>{gpsNote}</span>
              </div>
            )}
            {[
              { label: 'State / UT', value: selectedState, onChange: setSelectedState, opts: states.map((s) => ({ v: s, l: s })) },
              { label: 'District', value: selectedDistrict, onChange: setSelectedDistrict, opts: districts.map((d) => ({ v: d, l: d })) },
              { label: 'Block', value: selectedBlock, onChange: setSelectedBlock, opts: blocks.map((b) => ({ v: b, l: b })) },
            ].map((f) => (
              <div key={f.label}>
                <label className="block text-[11px] font-bold uppercase text-[#3B4F45] mb-1">{f.label}</label>
                <select
                  value={f.value}
                  onChange={(e) => f.onChange(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F7F9F6] border border-[#C8D4CA] text-sm text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:outline-none"
                >
                  {f.opts.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
                </select>
              </div>
            ))}

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#3B4F45] mb-1">Village / Panchayat</label>
              <select
                value={selectedPanchayatObj ? selectedPanchayatObj.id : ''}
                onChange={(e) => setSelectedPanchayatObj(panchayats.find((p) => String(p.id) === e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7F9F6] border border-[#C8D4CA] text-sm text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:outline-none"
              >
                {panchayats.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-1/3 py-2.5 mm-btn-secondary text-xs font-bold cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-2.5 mm-btn-primary text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{loading ? 'Creating...' : 'Create Account'}</span>
              </button>
            </div>
          </form>
        )}

        <div className="pt-4 border-t border-[#E1E8E2] text-center text-xs text-[#61746A]">
          Already have an account?{' '}
          <Link to="/login" className="text-[#174B37] font-bold hover:underline inline-flex items-center gap-1 ml-1">
            <LogIn className="h-3 w-3" />
            <span>Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
