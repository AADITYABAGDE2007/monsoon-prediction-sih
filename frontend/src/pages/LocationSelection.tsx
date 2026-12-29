import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import {
  fetchLocationStats,
  fetchStates,
  fetchDistricts,
  fetchBlocks,
  fetchPanchayats,
  searchLocations,
} from '../services/api';
import { detectDeviceLocation } from '../services/geolocation';
import { PageHeader } from '../components/ui/Primitives';
import {
  MapPin,
  Search,
  Check,
  RotateCcw,
  Map as MapIcon,
  ArrowRight,
  Compass,
  LocateFixed,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export default function LocationSelection() {
  const { lang, location, setLocation } = useApp();
  const navigate = useNavigate();

  const [stats, setStats] = useState<any>(null);
  const [states, setStates] = useState<string[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [blocks, setBlocks] = useState<string[]>([]);
  const [panchayats, setPanchayats] = useState<any[]>([]);

  const [selectedState, setSelectedState] = useState(location.state);
  const [selectedDistrict, setSelectedDistrict] = useState(location.district);
  const [selectedBlock, setSelectedBlock] = useState(location.block);
  const [selectedPanchayatObj, setSelectedPanchayatObj] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);

  const [detectingGps, setDetectingGps] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const pendingPanchayatIdRef = useRef<number | null>(location.id ?? null);

  useEffect(() => {
    fetchStates().then(setStates).catch(console.error);
    fetchLocationStats().then(setStats).catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedState) return;
    fetchDistricts(selectedState)
      .then((res) => {
        setDistricts(res);
        setSelectedDistrict((curr) => (res.includes(curr) ? curr : res[0] || ''));
      })
      .catch(console.error);
  }, [selectedState]);

  useEffect(() => {
    if (!selectedDistrict) return;
    fetchBlocks(selectedDistrict)
      .then((res) => {
        setBlocks(res);
        setSelectedBlock((curr) => (res.includes(curr) ? curr : res[0] || ''));
      })
      .catch(console.error);
  }, [selectedDistrict]);

  useEffect(() => {
    if (!selectedBlock) return;
    fetchPanchayats(selectedBlock)
      .then((res) => {
        setPanchayats(res);
        const preferred = pendingPanchayatIdRef.current
          ? res.find((p: any) => Number(p.id) === Number(pendingPanchayatIdRef.current))
          : null;
        setSelectedPanchayatObj(preferred || res[0] || null);
        pendingPanchayatIdRef.current = null;
      })
      .catch(console.error);
  }, [selectedBlock]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setSearchQuery(q);
    if (q.length >= 2) searchLocations(q).then(setSearchResults).catch(console.error);
    else setSearchResults([]);
  };

  const applySearchResult = (res: any) => {
    setLocation(res);
    navigate('/dashboard');
  };

  const handleUseCurrentLocation = async () => {
    setDetectingGps(true);
    setGpsStatus(null);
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
      setLocation(matched);
      setGpsStatus({
        type: 'success',
        text:
          lang === 'en'
            ? `Location detected: ${matched.block}, ${matched.district}, ${matched.state} (~${distanceKm} km away).`
            : `लोकेशन मिल गई: ${matched.block}, ${matched.district}, ${matched.state} (~${distanceKm} किमी दूर)।`,
      });
    } catch (err: any) {
      setGpsStatus({
        type: 'error',
        text: err?.message || (lang === 'en' ? 'Could not detect location.' : 'लोकेशन नहीं मिल सकी।'),
      });
    } finally {
      setDetectingGps(false);
    }
  };

  const handleApply = () => {
    if (!selectedPanchayatObj) return;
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
    navigate('/dashboard');
  };

  return (
    <div className="max-w-5xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow={lang === 'en' ? 'Your Area' : 'आपका क्षेत्र'}
        title={lang === 'en' ? 'Select Your Location' : 'अपना स्थान चुनें'}
        subtitle={
          stats
            ? `${stats.total_locations.toLocaleString()} villages & panchayats across ${stats.total_states} states`
            : 'State → District → Block → Village'
        }
        icon={Compass}
      />

      {/* Auto-detect with device GPS */}
      <div className="mm-card p-5 sm:p-6 bg-[#EAF4ED]/55 border-[#C8DECE] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm font-extrabold text-[#14241D] flex items-center gap-2">
            <LocateFixed className="h-4 w-4 text-[#174B37]" />
            <span>{lang === 'en' ? 'Auto-detect using GPS' : 'GPS से अपने आप स्थान चुनें'}</span>
          </div>
          <p className="text-xs text-[#3B4F45]">
            {lang === 'en'
              ? 'Turn on location on your phone or laptop to automatically pick the nearest block.'
              : 'अपने मोबाइल या लैपटॉप की लोकेशन चालू करें ताकि नजदीकी ब्लॉक अपने आप चुन लिया जाए।'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={detectingGps}
          className="mm-btn-primary px-5 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          {detectingGps ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
          <span>
            {detectingGps
              ? lang === 'en' ? 'Finding location...' : 'लोकेशन खोज रहे हैं...'
              : lang === 'en' ? 'Use Current Location' : 'वर्तमान स्थान उपयोग करें'}
          </span>
        </button>
      </div>

      {gpsStatus && (
        <div
          className={`p-3.5 border text-xs font-semibold flex flex-wrap items-center justify-between gap-3 ${
            gpsStatus.type === 'success'
              ? 'bg-[#EAF4ED] border-[#174B37] text-[#174B37]'
              : 'bg-[#FEF3F2] border-[#E7B5B0] text-[#B42318]'
          }`}
        >
          <div className="flex items-center gap-2">
            {gpsStatus.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
            )}
            <span>{gpsStatus.text}</span>
          </div>
          {gpsStatus.type === 'success' && (
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="mm-btn-secondary px-3.5 py-1.5 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{lang === 'en' ? 'View Forecast' : 'पूर्वानुमान देखें'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Quick Search */}
      <div className="mm-card p-6 relative">
        <label className="block text-[11px] font-bold text-[#61746A] uppercase tracking-wider mb-2">
          {lang === 'en' ? 'Quick Search' : 'त्वरित खोज'}
        </label>
        <div className="relative">
          <Search className="h-4 w-4 text-[#61746A] absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearch}
            placeholder={
              lang === 'en'
                ? "Search 'Anantapur', 'Betul', 'Pune', 'Patna'..."
                : "'बैतूल', 'पुणे', 'पटना' खोजें..."
            }
            className="w-full pl-10 pr-4 py-2.5 bg-[#F7F9F6] border border-[#C8D4CA] text-sm text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:bg-white focus:outline-none"
          />
        </div>
        {searchResults.length > 0 && (
          <div className="absolute left-6 right-6 top-[100px] z-20 bg-white border border-[#C8D4CA] shadow-xl max-h-60 overflow-y-auto divide-y divide-[#E1E8E2]">
            {searchResults.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => applySearchResult(item)}
                className="w-full text-left p-3.5 hover:bg-[#EAF4ED] flex items-center justify-between cursor-pointer"
              >
                <div>
                  <div className="text-sm font-bold text-[#14241D]">
                    {item.block} ({item.panchayat})
                  </div>
                  <div className="text-xs text-[#61746A]">
                    {item.district}, {item.state}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-[#174B37]" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Manual Hierarchy */}
      <div className="mm-card p-6 sm:p-8 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { label: lang === 'en' ? '1. State / UT' : '1. राज्य', value: selectedState, onChange: setSelectedState, opts: states.map((s) => ({ v: s, l: s })) },
            { label: lang === 'en' ? '2. District' : '2. ज़िला', value: selectedDistrict, onChange: setSelectedDistrict, opts: districts.map((d) => ({ v: d, l: d })) },
            { label: lang === 'en' ? '3. Block' : '3. ब्लॉक', value: selectedBlock, onChange: setSelectedBlock, opts: blocks.map((b) => ({ v: b, l: b })) },
          ].map((f) => (
            <div key={f.label}>
              <label className="block text-[11px] font-bold text-[#61746A] uppercase tracking-wider mb-1">{f.label}</label>
              <select
                value={f.value}
                onChange={(e) => f.onChange(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F7F9F6] border border-[#C8D4CA] text-sm text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:outline-none"
              >
                {f.opts.map((o) => (
                  <option key={o.v} value={o.v}>
                    {o.l}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <div>
            <label className="block text-[11px] font-bold text-[#61746A] uppercase tracking-wider mb-1">
              {lang === 'en' ? '4. Village / Panchayat' : '4. गाँव / पंचायत'}
            </label>
            <select
              value={selectedPanchayatObj ? selectedPanchayatObj.id : ''}
              onChange={(e) => setSelectedPanchayatObj(panchayats.find((p) => String(p.id) === e.target.value))}
              className="w-full px-3.5 py-2.5 bg-[#F7F9F6] border border-[#C8D4CA] text-sm text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:outline-none"
            >
              {panchayats.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-4 bg-[#EAF4ED] border border-[#C8DECE] flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#174B37]">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            <span>
              {selectedState} → {selectedDistrict} → {selectedBlock} → {selectedPanchayatObj?.name}
            </span>
          </div>
          {selectedPanchayatObj?.lat && (
            <span className="font-mono-num bg-white px-2.5 py-0.5 border border-[#C8DECE]">
              {Number(selectedPanchayatObj.lat).toFixed(2)}°N, {Number(selectedPanchayatObj.lon).toFixed(2)}°E
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleApply}
            className="mm-btn-primary px-6 py-2.5 text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Check className="h-4 w-4" /> {lang === 'en' ? 'Apply Location' : 'लागू करें'}
          </button>
          <button
            onClick={() => {
              setSelectedState('Madhya Pradesh');
              setSelectedDistrict('Betul');
              setSelectedBlock('Betul');
            }}
            className="mm-btn-secondary px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" /> {lang === 'en' ? 'Reset' : 'रीसेट'}
          </button>
          <button
            onClick={() => navigate('/map?pick=1')}
            className="mm-btn-outline ml-auto px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <MapIcon className="h-4 w-4 text-[#3478B9]" /> {lang === 'en' ? 'Pick on Map' : 'नक्शे पर चुनें'}
          </button>
        </div>
      </div>
    </div>
  );
}
