import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  fetchStates,
  fetchDistricts,
  fetchBlocks,
  fetchPanchayats,
} from '../../services/api';
import {
  Phone,
  User as UserIcon,
  MapPin,
  ArrowRight,
  CheckCircle2,
  LogIn,
  Globe,
  CloudRain,
} from 'lucide-react';

export default function Register() {
  const navigate = useNavigate();
  const { lang, setLang, setLocation } = useApp();
  const [step, setStep] = useState(1);

  const toggleLanguage = () => setLang(lang === 'en' ? 'hi' : 'en');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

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

  useEffect(() => {
    fetchStates()
      .then((res: string[]) => {
        setStates(res || []);
        if (res?.length) setSelectedState(res[0]);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedState) return;
    fetchDistricts(selectedState)
      .then((res: string[]) => {
        setDistricts(res || []);
        setSelectedDistrict(res?.[0] || '');
      })
      .catch(console.error);
  }, [selectedState]);

  useEffect(() => {
    if (!selectedDistrict) return;
    fetchBlocks(selectedDistrict)
      .then((res: string[]) => {
        setBlocks(res || []);
        setSelectedBlock(res?.[0] || '');
      })
      .catch(console.error);
  }, [selectedDistrict]);

  useEffect(() => {
    if (!selectedBlock) return;
    fetchPanchayats(selectedBlock)
      .then((res: any[]) => {
        setPanchayats(res || []);
        setSelectedPanchayatObj(res?.[0] || null);
      })
      .catch(console.error);
  }, [selectedBlock]);

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(lang === 'en' ? 'Please enter full name.' : 'कृपया अपना नाम दर्ज करें।');
      return;
    }
    if (phone.length < 10) {
      setError(lang === 'en' ? 'Please enter a valid 10-digit mobile number.' : 'कृपया 10 अंकों का मान्य मोबाइल नंबर दर्ज करें।');
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleRegisterComplete = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (selectedPanchayatObj) {
        setLocation({
          id: selectedPanchayatObj.id,
          state: selectedState,
          district: selectedDistrict,
          block: selectedBlock,
          panchayat: selectedPanchayatObj.name,
          block_id: selectedPanchayatObj.block_id,
          lat: selectedPanchayatObj.lat ?? 21.9,
          lon: selectedPanchayatObj.lon ?? 77.9,
        });
      }
      localStorage.setItem('mm_prefill_phone', phone);
      localStorage.setItem('mm_prefill_name', name);
      navigate('/login?registered=true');
    } catch {
      setError('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen mm-hero-surface flex flex-col justify-center items-center py-12 px-4 sm:px-6 relative">
      <div className="absolute top-5 left-5 right-5 flex items-center justify-between max-w-6xl mx-auto">
        <Link to="/" className="flex items-center gap-2">
          <div className="bg-gradient-to-br from-blue-700 to-blue-500 p-2 rounded-xl shadow-sm">
            <CloudRain className="h-4 w-4 text-white" />
          </div>
          <span className="text-base font-extrabold text-slate-900">MonsoonMitra</span>
        </Link>
        <button
          onClick={toggleLanguage}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white hover:bg-slate-50 border border-[#E4E9F1] text-slate-700 shadow-xs cursor-pointer"
        >
          <Globe className="h-3.5 w-3.5 text-blue-600" />
          <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
        </button>
      </div>

      <div className="max-w-md w-full space-y-6 mm-card p-8 sm:p-10 rounded-3xl">
        <div className="text-center">
          <div className="inline-flex p-3 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-700 mb-3">
            <MapPin className="h-7 w-7" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900">
            {step === 1
              ? lang === 'en' ? 'Farmer Registration' : 'नया किसान पंजीकरण'
              : lang === 'en' ? 'Select Village & Block' : 'अपना गाँव व ब्लॉक चुनें'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {step === 1
              ? lang === 'en'
                ? 'Enter your name and mobile number to personalize alerts'
                : 'मौसम अलर्ट पाने के लिए नाम एवं मोबाइल नंबर दर्ज करें'
              : lang === 'en'
              ? 'Lock onto your exact Panchayat coordinates (1,646 locations)'
              : 'अपने खेत का सटीक स्थान चुनें'}
          </p>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2">
          <div className={`h-2 rounded-full transition-all ${step === 1 ? 'w-8 bg-blue-700' : 'w-2 bg-slate-200'}`} />
          <div className={`h-2 rounded-full transition-all ${step === 2 ? 'w-8 bg-blue-700' : 'w-2 bg-slate-200'}`} />
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            {error}
          </div>
        )}

        {step === 1 ? (
          <form className="space-y-4" onSubmit={handleNext}>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                {lang === 'en' ? 'Farmer Name' : 'किसान का पूरा नाम'}
              </label>
              <div className="relative">
                <UserIcon className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  className="rounded-xl block w-full pl-10 pr-3 py-3 bg-[#F6F8FB] border border-[#CBD5E1] text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-blue-600 focus:bg-white focus:outline-none text-sm"
                  placeholder={lang === 'en' ? 'e.g. Ramesh Patel' : 'उदा. रमेश पटेल'}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                {lang === 'en' ? 'Mobile Number (10 Digits)' : 'मोबाइल नंबर (10 अंक)'}
              </label>
              <div className="relative">
                <Phone className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  required
                  maxLength={10}
                  className="rounded-xl block w-full pl-10 pr-3 py-3 bg-[#F6F8FB] border border-[#CBD5E1] text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-blue-600 focus:bg-white focus:outline-none text-sm font-mono-num"
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex justify-center py-3.5 px-4 text-sm font-bold rounded-xl text-white bg-blue-700 hover:bg-blue-800 transition shadow-sm items-center gap-2 cursor-pointer"
            >
              <span>{lang === 'en' ? 'Next: Select Location' : 'आगे बढ़ें: स्थान चुनें'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <form className="space-y-4" onSubmit={handleRegisterComplete}>
            {[
              {
                label: lang === 'en' ? '1. State' : '1. राज्य',
                value: selectedState,
                onChange: setSelectedState,
                options: states.map((s) => ({ value: s, label: s })),
              },
              {
                label: lang === 'en' ? '2. District' : '2. ज़िला',
                value: selectedDistrict,
                onChange: setSelectedDistrict,
                options: districts.map((d) => ({ value: d, label: d })),
              },
              {
                label: lang === 'en' ? '3. Block (Tehsil)' : '3. ब्लॉक / तहसील',
                value: selectedBlock,
                onChange: setSelectedBlock,
                options: blocks.map((b) => ({ value: b, label: b })),
              },
            ].map((field) => (
              <div key={field.label}>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  {field.label}
                </label>
                <select
                  className="w-full px-3 py-2.5 bg-[#F6F8FB] border border-[#CBD5E1] rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-600 focus:bg-white focus:outline-none"
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                >
                  {field.options.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            ))}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                {lang === 'en' ? '4. Gram Panchayat' : '4. ग्राम पंचायत'}
              </label>
              <select
                className="w-full px-3 py-2.5 bg-[#F6F8FB] border border-[#CBD5E1] rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-600 focus:bg-white focus:outline-none"
                value={selectedPanchayatObj ? selectedPanchayatObj.id : ''}
                onChange={(e) => {
                  const p = panchayats.find((item) => String(item.id) === e.target.value);
                  setSelectedPanchayatObj(p);
                }}
              >
                {panchayats.map((pan) => (
                  <option key={pan.id} value={pan.id}>{pan.name}</option>
                ))}
              </select>
            </div>

            {selectedPanchayatObj?.lat && (
              <div className="text-[11px] font-mono-num text-blue-700 bg-blue-50 border border-blue-100 px-3 py-2 rounded-xl flex items-center justify-between">
                <span>Locked coordinates:</span>
                <span className="font-bold">
                  {Number(selectedPanchayatObj.lat).toFixed(2)}°N, {Number(selectedPanchayatObj.lon).toFixed(2)}°E
                </span>
              </div>
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-1/3 py-3 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
              >
                {lang === 'en' ? 'Back' : 'पीछे'}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{loading ? 'Saving...' : lang === 'en' ? 'Complete Registration' : 'पंजीकरण पूरा करें'}</span>
              </button>
            </div>
          </form>
        )}

        <div className="pt-4 border-t border-slate-100 text-center">
          <p className="text-xs text-slate-500">
            {lang === 'en' ? 'Already registered?' : 'पहले से खाता है?'}{' '}
            <Link to="/login" className="text-blue-700 hover:text-blue-800 font-bold hover:underline inline-flex items-center gap-1 ml-1">
              <LogIn className="h-3 w-3" />
              <span>{lang === 'en' ? 'Login via OTP' : 'OTP से लॉगिन करें'}</span>
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
