import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import {
  fetchStates,
  fetchDistricts,
  fetchBlocks,
  fetchPanchayats,
  geocodeLocations,
} from '../services/api';
import { detectDeviceLocation } from '../services/geolocation';
import { PageHeader } from '../components/ui/Primitives';
import {
  MapPin,
  Search,
  Check,
  Map as MapIcon,
  ArrowRight,
  Compass,
  LocateFixed,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export default function LocationSelection() {
  const { lang, location, setLocation } = useApp();
  const navigate = useNavigate();

  // Live all-India village/town/block search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchDone, setSearchDone] = useState(false);
  const searchTimerRef = useRef<number | null>(null);

  // GPS status
  const [detectingGps, setDetectingGps] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Secondary manual browse dropdowns
  const [showBrowse, setShowBrowse] = useState(false);
  const [states, setStates] = useState<string[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [blocks, setBlocks] = useState<string[]>([]);
  const [panchayats, setPanchayats] = useState<any[]>([]);
  const [selectedState, setSelectedState] = useState(location.state);
  const [selectedDistrict, setSelectedDistrict] = useState(location.district);
  const [selectedBlock, setSelectedBlock] = useState(location.block);
  const [selectedPanchayatObj, setSelectedPanchayatObj] = useState<any>(null);

  useEffect(() => {
    if (!showBrowse) return;
    if (states.length === 0) {
      fetchStates().then(setStates).catch(console.error);
    }
  }, [showBrowse, states.length]);

  useEffect(() => {
    if (!showBrowse || !selectedState) return;
    fetchDistricts(selectedState)
      .then((res) => {
        setDistricts(res);
        setSelectedDistrict((curr) => (res.includes(curr) ? curr : res[0] || ''));
      })
      .catch(console.error);
  }, [showBrowse, selectedState]);

  useEffect(() => {
    if (!showBrowse || !selectedDistrict) return;
    fetchBlocks(selectedDistrict)
      .then((res) => {
        setBlocks(res);
        setSelectedBlock((curr) => (res.includes(curr) ? curr : res[0] || ''));
      })
      .catch(console.error);
  }, [showBrowse, selectedDistrict]);

  useEffect(() => {
    if (!showBrowse || !selectedBlock) return;
    fetchPanchayats(selectedBlock)
      .then((res) => {
        setPanchayats(res);
        setSelectedPanchayatObj(res[0] || null);
      })
      .catch(console.error);
  }, [showBrowse, selectedBlock]);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
    };
  }, []);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setSearchQuery(q);
    setSearchDone(false);

    if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);

    if (q.trim().length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    setSearching(true);
    searchTimerRef.current = window.setTimeout(() => {
      geocodeLocations(q.trim())
        .then((res) => {
          setSearchResults(res || []);
          setSearchDone(true);
        })
        .catch(() => {
          setSearchResults([]);
          setSearchDone(true);
        })
        .finally(() => setSearching(false));
    }, 450);
  };

  const applySearchResult = (res: any) => {
    setLocation({
      id: Number(res.id ?? 0),
      state: res.state,
      district: res.district,
      block: res.block,
      panchayat: res.panchayat,
      block_id: res.block_id,
      lat: Number(res.lat),
      lon: Number(res.lon),
    });
    navigate('/dashboard');
  };

  const handleUseCurrentLocation = async () => {
    setDetectingGps(true);
    setGpsStatus(null);
    try {
      const { location: matched, distanceKm } = await detectDeviceLocation(lang);
      setLocation(matched);
      setGpsStatus({
        type: 'success',
        text:
          lang === 'en'
            ? `Detected: ${matched.panchayat}${matched.block !== matched.panchayat ? `, ${matched.block}` : ''}, ${matched.district}, ${matched.state}${distanceKm > 0 ? ` (~${distanceKm} km away)` : ''}.`
            : `लोकेशन मिल गई: ${matched.panchayat}${matched.block !== matched.panchayat ? `, ${matched.block}` : ''}, ${matched.district}, ${matched.state}${distanceKm > 0 ? ` (~${distanceKm} किमी दूर)` : ''}।`,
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

  const handleApplyBrowse = () => {
    if (!selectedPanchayatObj) return;
    setLocation({
      id: selectedPanchayatObj.id,
      state: selectedState,
      district: selectedDistrict,
      block: selectedBlock,
      panchayat: selectedPanchayatObj.name,
      block_id: selectedPanchayatObj.block_id,
      lat: Number(selectedPanchayatObj.lat),
      lon: Number(selectedPanchayatObj.lon),
    });
    navigate('/dashboard');
  };

  return (
    <div className="max-w-4xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <PageHeader
        eyebrow={lang === 'en' ? 'Your Area' : 'आपका क्षेत्र'}
        title={lang === 'en' ? 'Select Your Village or Block' : 'अपना गाँव या ब्लॉक चुनें'}
        subtitle={
          lang === 'en'
            ? 'Search any village, gram panchayat, tehsil, or district across India — forecasts use exact local coordinates.'
            : 'भारत के किसी भी गाँव, ग्राम पंचायत, तहसील या ज़िले को खोजें — पूर्वानुमान सीधे आपके सटीक स्थान पर मिलता है।'
        }
        icon={Compass}
      />

      {/* Current active location card */}
      <div className="mm-card p-4 sm:p-5 bg-white border-[#C8DECE] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="bg-[#EAF4ED] p-2 text-[#174B37] flex-shrink-0">
            <MapPin className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#61746A]">
              {lang === 'en' ? 'Currently Selected' : 'वर्तमान में चुना गया'}
            </div>
            <div className="text-sm font-extrabold text-[#14241D] truncate">
              {location.panchayat}
              {location.block && location.block !== location.panchayat ? ` · ${location.block}` : ''}, {location.district}, {location.state}
            </div>
          </div>
        </div>
        <span className="font-mono-num text-xs bg-[#F7F9F6] px-2.5 py-1 border border-[#E1E8E2] text-[#3B4F45]">
          {Number(location.lat).toFixed(3)}°N, {Number(location.lon).toFixed(3)}°E
        </span>
      </div>

      {/* Primary: Search Any Village in India */}
      <div className="mm-card p-6 space-y-4">
        <label className="block text-xs font-extrabold uppercase tracking-wider text-[#14241D]">
          {lang === 'en' ? 'Search Any Village, Town, or District' : 'कोई भी गाँव, शहर या ज़िला खोजें'}
        </label>
        <div className="relative">
          <Search className="h-4 w-4 text-[#61746A] absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearch}
            placeholder={
              lang === 'en'
                ? "Type your village name (e.g. Sawajpani, Pandhurna, Betul)..."
                : "अपने गाँव का नाम लिखें (जैसे Sawajpani, Pandhurna, Betul)..."
            }
            className="w-full pl-10 pr-10 py-2.5 bg-[#F7F9F6] border border-[#C8D4CA] text-sm text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:bg-white focus:outline-none"
          />
          {searching && (
            <Loader2 className="h-4 w-4 text-[#174B37] animate-spin absolute right-3.5 top-3" />
          )}
        </div>

        {/* Live results */}
        {searchResults.length > 0 && (
          <div className="border border-[#C8D4CA] bg-white divide-y divide-[#E1E8E2] max-h-80 overflow-y-auto">
            {searchResults.map((item, idx) => (
              <button
                key={`${item.block_id}-${idx}`}
                type="button"
                onClick={() => applySearchResult(item)}
                className="w-full text-left p-3.5 hover:bg-[#EAF4ED] flex items-center justify-between gap-3 cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#14241D] truncate">
                    {item.panchayat}
                    {item.block && item.block.toLowerCase() !== item.panchayat.toLowerCase()
                      ? ` (${item.block})`
                      : ''}
                  </div>
                  <div className="text-xs text-[#61746A] truncate">
                    {item.district}, {item.state}
                    <span className="font-mono-num ml-2 text-[#3B4F45]">
                      {Number(item.lat).toFixed(3)}°N, {Number(item.lon).toFixed(3)}°E
                    </span>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-[#174B37] flex-shrink-0" />
              </button>
            ))}
          </div>
        )}

        {searchDone && !searching && searchResults.length === 0 && searchQuery.trim().length >= 2 && (
          <div className="p-3.5 bg-[#F7F9F6] border border-[#E1E8E2] text-xs text-[#61746A]">
            {lang === 'en'
              ? 'No exact match found. Try adding your district name (e.g. "Sawajpani Pandhurna") or use GPS / Pick on Map below.'
              : 'सीधा नाम नहीं मिला। कृपया ज़िले का नाम जोड़कर खोजें (जैसे "Sawajpani Pandhurna") या नीचे GPS / नक्शा उपयोग करें।'}
          </div>
        )}

        {/* GPS & Pick on Map quick actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={detectingGps}
            className="mm-btn-primary py-3 px-4 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {detectingGps ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
            <span>
              {detectingGps
                ? lang === 'en' ? 'Finding your village...' : 'आपका गाँव खोज रहे हैं...'
                : lang === 'en' ? 'Use My Current Location (GPS)' : 'मेरी वर्तमान लोकेशन उपयोग करें (GPS)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/map?pick=1')}
            className="mm-btn-secondary py-3 px-4 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <MapIcon className="h-4 w-4" />
            <span>{lang === 'en' ? 'Pick Exact Spot on Map' : 'नक्शे पर सटीक जगह चुनें'}</span>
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
                className="mm-btn-primary px-3.5 py-1.5 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{lang === 'en' ? 'View Forecast' : 'पूर्वानुमान देखें'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Collapsible quick list */}
      <div className="mm-card">
        <button
          type="button"
          onClick={() => setShowBrowse((v) => !v)}
          className="w-full p-5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#F7F9F6] transition-colors"
        >
          <div>
            <div className="text-sm font-bold text-[#14241D]">
              {lang === 'en' ? 'Browse Listed District Blocks' : 'सूची से ज़िला / ब्लॉक चुनें'}
            </div>
            <div className="text-xs text-[#61746A] mt-0.5">
              {lang === 'en'
                ? 'Quick list of major blocks (use Search, GPS, or Map above for any specific village).'
                : 'प्रमुख ब्लॉकों की सूची (किसी भी खास गाँव के लिए ऊपर खोज, GPS या नक्शा उपयोग करें)।'}
            </div>
          </div>
          {showBrowse ? (
            <ChevronUp className="h-4 w-4 text-[#61746A] flex-shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#61746A] flex-shrink-0" />
          )}
        </button>

        {showBrowse && (
          <div className="p-5 pt-0 border-t border-[#E1E8E2] space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
              {[
                { label: lang === 'en' ? '1. State / UT' : '1. राज्य', value: selectedState, onChange: setSelectedState, opts: states.map((s) => ({ v: s, l: s })) },
                { label: lang === 'en' ? '2. District' : '2. ज़िला', value: selectedDistrict, onChange: setSelectedDistrict, opts: districts.map((d) => ({ v: d, l: d })) },
                { label: lang === 'en' ? '3. Block' : '3. ब्लॉक', value: selectedBlock, onChange: setSelectedBlock, opts: blocks.map((b) => ({ v: b, l: b })) },
              ].map((f) => (
                <div key={f.label}>
                  <label className="block text-[11px] font-bold text-[#61746A] uppercase tracking-wider mb-1">
                    {f.label}
                  </label>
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
                  {lang === 'en' ? '4. Area' : '4. क्षेत्र'}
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

            <button
              onClick={handleApplyBrowse}
              className="mm-btn-primary px-6 py-2.5 text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Check className="h-4 w-4" /> {lang === 'en' ? 'Apply Selected Block' : 'चुनें'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
