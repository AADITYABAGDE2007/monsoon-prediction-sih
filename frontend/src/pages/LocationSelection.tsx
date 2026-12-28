import React, { useState, useEffect } from 'react';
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
import { PageHeader } from '../components/ui/Primitives';
import { MapPin, Search, Check, RotateCcw, Map as MapIcon, ArrowRight, Compass } from 'lucide-react';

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

  useEffect(() => {
    fetchStates().then(setStates).catch(console.error);
    fetchLocationStats().then(setStats).catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedState) return;
    fetchDistricts(selectedState).then((res) => {
      setDistricts(res);
      if (!res.includes(selectedDistrict)) setSelectedDistrict(res[0] || '');
    }).catch(console.error);
  }, [selectedState]);

  useEffect(() => {
    if (!selectedDistrict) return;
    fetchBlocks(selectedDistrict).then((res) => {
      setBlocks(res);
      if (!res.includes(selectedBlock)) setSelectedBlock(res[0] || '');
    }).catch(console.error);
  }, [selectedDistrict]);

  useEffect(() => {
    if (!selectedBlock) return;
    fetchPanchayats(selectedBlock).then((res) => {
      setPanchayats(res);
      setSelectedPanchayatObj(res[0] || null);
    }).catch(console.error);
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
        eyebrow={lang === 'en' ? 'Administrative Hierarchy' : 'प्रशासनिक पदानुक्रम'}
        title={lang === 'en' ? 'Select Your Location' : 'अपना स्थान चुनें'}
        subtitle={stats ? `${stats.total_locations.toLocaleString()} mapped villages/panchayats across ${stats.total_states} States & UTs` : 'State → District → Block → Village'}
        icon={Compass}
      />

      <div className="mm-card rounded-2xl p-6 relative">
        <label className="block text-[11px] font-bold text-[#61746A] uppercase tracking-wider mb-2">
          {lang === 'en' ? 'Quick Search' : 'त्वरित खोज'}
        </label>
        <div className="relative">
          <Search className="h-4 w-4 text-[#61746A] absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearch}
            placeholder="Search 'Anantapur', 'Betul', 'Pune', 'Patna'..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#F7F9F6] border border-[#C8D4CA] rounded-xl text-sm text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:bg-white focus:outline-none"
          />
        </div>
        {searchResults.length > 0 && (
          <div className="absolute left-6 right-6 top-[100px] z-20 bg-white border border-[#E1E8E2] rounded-xl shadow-xl max-h-60 overflow-y-auto divide-y divide-[#E1E8E2]">
            {searchResults.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => applySearchResult(item)}
                className="w-full text-left p-3.5 hover:bg-[#EAF4ED] flex items-center justify-between cursor-pointer"
              >
                <div>
                  <div className="text-sm font-bold text-[#14241D]">{item.block} ({item.panchayat})</div>
                  <div className="text-xs text-[#61746A]">{item.district}, {item.state}</div>
                </div>
                <ArrowRight className="h-4 w-4 text-[#174B37]" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mm-card rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { label: '1. State / UT', value: selectedState, onChange: setSelectedState, opts: states.map((s) => ({ v: s, l: s })) },
            { label: '2. District', value: selectedDistrict, onChange: setSelectedDistrict, opts: districts.map((d) => ({ v: d, l: d })) },
            { label: '3. Block', value: selectedBlock, onChange: setSelectedBlock, opts: blocks.map((b) => ({ v: b, l: b })) },
          ].map((f) => (
            <div key={f.label}>
              <label className="block text-[11px] font-bold text-[#61746A] uppercase tracking-wider mb-1">{f.label}</label>
              <select
                value={f.value}
                onChange={(e) => f.onChange(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F7F9F6] border border-[#C8D4CA] rounded-xl text-sm text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:outline-none"
              >
                {f.opts.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
              </select>
            </div>
          ))}
          <div>
            <label className="block text-[11px] font-bold text-[#61746A] uppercase tracking-wider mb-1">4. Village / Panchayat</label>
            <select
              value={selectedPanchayatObj ? selectedPanchayatObj.id : ''}
              onChange={(e) => setSelectedPanchayatObj(panchayats.find((p) => String(p.id) === e.target.value))}
              className="w-full px-3.5 py-2.5 bg-[#F7F9F6] border border-[#C8D4CA] rounded-xl text-sm text-[#14241D] focus:ring-2 focus:ring-[#174B37] focus:outline-none"
            >
              {panchayats.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#EAF4ED] border border-[#C8DECE] flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#174B37]">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            <span>{selectedState} → {selectedDistrict} → {selectedBlock} → {selectedPanchayatObj?.name}</span>
          </div>
          {selectedPanchayatObj?.lat && (
            <span className="font-mono-num bg-white px-2.5 py-0.5 rounded-full border border-[#C8DECE]">
              {Number(selectedPanchayatObj.lat).toFixed(2)}°N, {Number(selectedPanchayatObj.lon).toFixed(2)}°E
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button onClick={handleApply} className="mm-btn-primary px-6 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer">
            <Check className="h-4 w-4" /> {lang === 'en' ? 'Apply Location' : 'लागू करें'}
          </button>
          <button
            onClick={() => { setSelectedState('Madhya Pradesh'); setSelectedDistrict('Betul'); setSelectedBlock('Betul'); }}
            className="mm-btn-secondary px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" /> Reset
          </button>
          <button
            onClick={() => navigate('/map')}
            className="ml-auto px-5 py-2.5 rounded-xl bg-white border border-[#C8D4CA] text-[#14241D] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#F7F9F6] cursor-pointer"
          >
            <MapIcon className="h-4 w-4 text-[#3478B9]" /> Pick on Map
          </button>
        </div>
      </div>
    </div>
  );
}
