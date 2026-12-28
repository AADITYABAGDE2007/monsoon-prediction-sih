import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { 
  CloudLightning, 
  Sprout, 
  ShieldAlert, 
  ArrowRight, 
  MapPin, 
  Cpu, 
  Sparkles, 
  CheckCircle2, 
  TrendingUp, 
  ShieldCheck,
  UserPlus,
  LogIn,
  Globe
} from 'lucide-react';
import Footer from '../components/layout/Footer';

export default function LandingPage() {
  const { lang, setLang, user } = useApp();

  const toggleLanguage = () => {
    setLang(lang === 'en' ? 'hi' : 'en');
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100">
      
      {/* Top Header for Landing Page */}
      <header className="border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-gradient-to-tr from-blue-600 to-cyan-400 p-2 rounded-xl shadow-lg shadow-blue-500/20">
              <CloudLightning className="h-6 w-6 text-white" />
            </div>
            <span className="text-xl font-black bg-gradient-to-r from-white via-slate-100 to-cyan-300 bg-clip-text text-transparent">
              MonsoonMitra
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Language Switcher */}
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 transition-all shadow-md"
            >
              <Globe className="h-3.5 w-3.5 text-cyan-400" />
              <span>{lang === 'en' ? 'हिंदी' : 'English'}</span>
            </button>

            {user ? (
              <Link
                to="/dashboard"
                className="bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold px-4 py-2 rounded-xl transition shadow-md flex items-center gap-1.5"
              >
                <span>{lang === 'en' ? 'Open Dashboard' : 'डैशबोर्ड खोलें'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-xs sm:text-sm font-bold text-slate-300 hover:text-white px-3 py-2 rounded-xl transition flex items-center gap-1"
                >
                  <LogIn className="h-4 w-4 text-cyan-400" />
                  <span>{lang === 'en' ? 'Login' : 'लॉगिन'}</span>
                </Link>
                <Link
                  to="/register"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold px-4 py-2 rounded-xl transition shadow-md shadow-emerald-700/20 flex items-center gap-1.5"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{lang === 'en' ? 'Register' : 'पंजीकरण करें'}</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section with AI Generated Background */}
      <section className="relative overflow-hidden min-h-[85vh] flex items-center">
        {/* AI Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-105 transition-transform duration-1000"
          style={{ backgroundImage: 'url("/monsoon_hero.jpg")' }}
        />
        {/* Dark Gradient Overlay for optimal readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-900/60" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 z-10">
          <div className="max-w-3xl">
            {/* Pill Tag */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/20 border border-blue-400/30 text-cyan-300 text-xs font-semibold mb-6 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300 animate-pulse" />
              <span>
                {lang === 'en' 
                  ? 'SIH26086 • Hyperlocal Monsoon & Crop Decision AI' 
                  : 'SIH26086 • ग्राम-स्तरीय मानसून और फसल निर्णय AI'}
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-tight mb-6">
              {lang === 'en' ? (
                <>
                  Hyperlocal Monsoon AI <br />
                  <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-emerald-400 bg-clip-text text-transparent">
                    Down to Village & Block Scale
                  </span>
                </>
              ) : (
                <>
                  मानसून की सटीक AI भविष्यवाणी, <br />
                  <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-emerald-400 bg-clip-text text-transparent">
                    सीधे आपके ब्लॉक और गाँव तक
                  </span>
                </>
              )}
            </h1>

            {/* Sub-headline */}
            <p className="text-base sm:text-lg text-slate-300 mb-8 leading-relaxed font-normal">
              {lang === 'en'
                ? 'MonsoonMitra uses calibrated XGBoost models & ERA5 atmospheric reanalysis across 34 planetary variables to deliver 7-day and 14-day Onset & Dry-Spell alerts before they happen.'
                : 'मानसून मित्र 34 वायुमंडलीय संकेतों और AI मॉडलों की मदद से 7 और 14 दिन पहले मानसून आगमन और सूखे (Dry Spells) की चेतावनी सीधे किसान के मोबाइल पर देता है।'}
            </p>

            {/* CTAs - Auth Flow Directed */}
            <div className="flex flex-col sm:flex-row gap-4 mb-12">
              {user ? (
                <Link 
                  to="/dashboard" 
                  className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white px-8 py-4 rounded-2xl font-bold text-base text-center transition-all shadow-xl shadow-cyan-500/25 flex items-center justify-center gap-2 group"
                >
                  <span>{lang === 'en' ? 'Go to Dashboard' : 'डैशबोर्ड पर जाएँ'}</span>
                  <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Link>
              ) : (
                <>
                  <Link 
                    to="/register" 
                    className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-8 py-4 rounded-2xl font-bold text-base text-center transition-all shadow-xl shadow-emerald-500/25 flex items-center justify-center gap-2 group"
                  >
                    <UserPlus className="h-5 w-5" />
                    <span>{lang === 'en' ? 'Step 1: Register Farmer' : 'चरण 1: नया किसान पंजीकरण'}</span>
                    <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </Link>

                  <Link 
                    to="/login" 
                    className="bg-slate-900/90 hover:bg-slate-800/90 border border-slate-700 text-white px-8 py-4 rounded-2xl font-bold text-base text-center transition-all shadow-lg flex items-center justify-center gap-2 backdrop-blur-md"
                  >
                    <LogIn className="h-5 w-5 text-cyan-400" />
                    <span>{lang === 'en' ? 'Step 2: Kisan Login (OTP)' : 'चरण 2: किसान लॉगिन (OTP)'}</span>
                  </Link>
                </>
              )}
            </div>

            {/* Quick trust metrics */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800/80">
              <div>
                <div className="text-2xl font-black text-cyan-400">28+8</div>
                <div className="text-xs text-slate-400 font-medium">
                  {lang === 'en' ? 'States & UTs Covered' : 'सभी राज्य और केंद्र शासित प्रदेश'}
                </div>
              </div>
              <div>
                <div className="text-2xl font-black text-emerald-400">34</div>
                <div className="text-xs text-slate-400 font-medium">
                  {lang === 'en' ? 'Atmospheric Features' : 'AI वायुमंडलीय चर'}
                </div>
              </div>
              <div>
                <div className="text-2xl font-black text-blue-400">SHAP</div>
                <div className="text-xs text-slate-400 font-medium">
                  {lang === 'en' ? 'Explainable AI Transparency' : 'पूर्ण AI पारदर्शिता'}
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Problem Statement & How It Works Section */}
      <section className="py-20 bg-slate-950 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start mb-16">
            <div className="lg:col-span-5 space-y-4">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-widest block">
                {lang === 'en' ? 'The Problem We Solve' : 'मुख्य समस्या जिसका हम समाधान करते हैं'}
              </span>
              <h2 className="text-3xl font-extrabold text-white leading-tight">
                {lang === 'en'
                  ? 'Why City Weather Apps Fail Indian Farmers'
                  : 'साधारण मौसम ऐप किसानों के काम क्यों नहीं आते?'}
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                {lang === 'en'
                  ? 'Standard weather apps only show city-level temperature. They do not tell a farmer whether monsoon onset has truly arrived at their block, whether a 5–7 day dry spell (monsoon break) is coming, or whether to turn on the irrigation pump today.'
                  : 'सामान्य मौसम ऐप केवल शहर का तापमान दिखाते हैं। वे यह नहीं बताते कि आपके ब्लॉक में मानसून की असली शुरुआत कब होगी, 5–7 दिनों का सूखा दौर (ब्रेक) कब आएगा, या आज सिंचाई करनी चाहिए या नहीं।'}
              </p>
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200 leading-relaxed">
                {lang === 'en'
                  ? 'Result: Premature sowing causes seed failure, and irrigating right before unpredicted rain wastes ₹350–₹500/day in diesel & electricity.'
                  : 'नतीजा: गलत समय पर बुवाई से बीज खराब होते हैं और बारिश से ठीक पहले सिंचाई करने पर प्रतिदिन ₹350–₹500 डीजल/बिजली व्यर्थ जाती है।'}
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl space-y-2">
                <div className="text-xs font-black text-cyan-400 uppercase">01 • {lang === 'en' ? 'Select Your Block' : 'अपना ब्लॉक चुनें'}</div>
                <h3 className="text-base font-bold text-white">{lang === 'en' ? 'Exact Gram Panchayat Coordinates' : 'सटीक ग्राम पंचायत निर्देशांक'}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {lang === 'en'
                    ? 'Choose your State, District, Block & Panchayat to lock onto your exact latitude and longitude.'
                    : 'अपने राज्य, जिले, ब्लॉक और पंचायत का चयन कर सटीक स्थान (Lat/Lon) सेट करें।'}
                </p>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl space-y-2">
                <div className="text-xs font-black text-blue-400 uppercase">02 • {lang === 'en' ? 'Live Atmospheric Sync' : 'लाइव मौसम डेटा सिंक'}</div>
                <h3 className="text-base font-bold text-white">{lang === 'en' ? 'Open-Meteo ECMWF/GFS Feed' : 'Open-Meteo लाइव वायुमंडलीय डेटा'}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {lang === 'en'
                    ? 'Fetches past 15-day rainfall history, humidity, wind shear, surface pressure & 16-day forecast for your block.'
                    : 'पिछले 15 दिनों की वर्षा, नमी, हवा की गति, दबाव और अगले 16 दिनों का लाइव पूर्वानुमान प्राप्त करता है।'}
                </p>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl space-y-2">
                <div className="text-xs font-black text-purple-400 uppercase">03 • {lang === 'en' ? 'XGBoost + SHAP AI' : 'XGBoost + SHAP विश्लेषण'}</div>
                <h3 className="text-base font-bold text-white">{lang === 'en' ? '34-Feature Calibrated Inference' : '34 वायुमंडलीय संकेतों पर AI गणना'}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {lang === 'en'
                    ? 'Runs 4 calibrated XGBoost models (Onset 7d/14d & Break 7d/14d) with SHAP explainability showing why each score was predicted.'
                    : '4 कैलिब्रेटेड XGBoost मॉडल (आगमन और सूखा दौर) चलते हैं और SHAP दिखाता है कि AI ने यह निर्णय क्यों लिया।'}
                </p>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl space-y-2">
                <div className="text-xs font-black text-emerald-400 uppercase">04 • {lang === 'en' ? 'Clear Farm Action' : 'सीधा कृषि निर्णय'}</div>
                <h3 className="text-base font-bold text-white">{lang === 'en' ? 'Irrigate vs Hold & Voice Advisory' : 'सिंचाई निर्णय एवं हिंदी आवाज सलाह'}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {lang === 'en'
                    ? 'Converts probabilities into a simple Irrigate / Hold Irrigation decision, Hindi Voice advisory, and shareable WhatsApp alerts.'
                    : 'जटिल डेटा को सरल "सिंचाई रोकें या करें" निर्णय, हिंदी आवाज सलाह और व्हाट्सएप शेयर करने योग्य अलर्ट में बदलता है।'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards Grid */}
      <section className="py-20 bg-slate-900/50 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs font-bold text-cyan-400 uppercase tracking-widest block mb-2">
              {lang === 'en' ? 'Production Scale Architecture' : 'राष्ट्रीय स्तर की प्रणाली'}
            </span>
            <h2 className="text-3xl font-extrabold text-white">
              {lang === 'en' ? 'How MonsoonMitra Protects Your Harvest' : 'मानसून मित्र आपकी फसल की सुरक्षा कैसे करता है'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Card 1 */}
            <div className="bg-slate-900/90 border border-slate-800 p-8 rounded-3xl hover:border-blue-500/50 transition-all hover:shadow-xl hover:shadow-blue-500/10">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center mb-6">
                <CloudLightning className="h-6 w-6 text-cyan-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">
                {lang === 'en' ? 'Onset & Break Prediction' : 'मानसून आगमन एवं सूखे की भविष्यवाणी'}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                {lang === 'en'
                  ? 'Dual-horizon XGBoost classifiers deliver calibrated probabilities for 7-day and 14-day rainfall onset and dry spells.'
                  : '7 दिन और 14 दिन के सटीक अग्रिम पूर्वानुमान ताकि सही समय पर खरीफ और रबी की बुवाई की जा सके।'}
              </p>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-400">
                <CheckCircle2 className="h-3.5 w-3.5" /> Isotonic Calibrated
              </div>
            </div>

            {/* Card 2 */}
            <div className="bg-slate-900/90 border border-slate-800 p-8 rounded-3xl hover:border-emerald-500/50 transition-all hover:shadow-xl hover:shadow-emerald-500/10">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mb-6">
                <Sprout className="h-6 w-6 text-emerald-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">
                {lang === 'en' ? 'Vernacular Audio Crop Advisory' : 'आवाज़ में सुनें फसल कृषि सलाह'}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                {lang === 'en'
                  ? 'Real-time agronomic advisories tailored to crop type and growth stage with browser-native Hindi Text-to-Speech.'
                  : 'मौसम अनुसार फसल सुरक्षा सलाह, जिसे किसान सीधे आवाज़ (Hindi TTS) में सुन सकते हैं और व्हाट्सएप पर शेयर कर सकते हैं।'}
              </p>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" /> Hindi Voice TTS + WhatsApp
              </div>
            </div>

            {/* Card 3 */}
            <div className="bg-slate-900/90 border border-slate-800 p-8 rounded-3xl hover:border-purple-500/50 transition-all hover:shadow-xl hover:shadow-purple-500/10">
              <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center mb-6">
                <Cpu className="h-6 w-6 text-purple-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">
                {lang === 'en' ? 'SHAP Explainable AI' : 'पारदर्शी AI निर्णय (Explainable AI)'}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                {lang === 'en'
                  ? 'Complete transparency for scientists and policy makers showing exactly which atmospheric variables drove each forecast.'
                  : 'सरकारी अधिकारियों एवं वैज्ञानिकों के भरोसे के लिए SHAP वैल्यूज से दिखता है कि AI ने यह निर्णय किन कारणों से लिया।'}
              </p>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-purple-400">
                <CheckCircle2 className="h-3.5 w-3.5" /> Native XGBoost SHAP TreeExplainer
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />

    </div>
  );
}
