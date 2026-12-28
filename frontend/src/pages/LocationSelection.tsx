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
import {
  MapPin,
  Search,
  Check,
  RotateCcw,
  Map as MapIcon,
  ArrowRight,
  Compass,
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

  useEffect(() => {
    fetchStates().then(setStates).catch(console.error);
    fetchLocationStats().then(setStats).catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedState) return;
    fetchDistricts(selectedState)
      .then((res) => {
        setDistricts(res);
        if (!res.includes(selectedDistrict)) setSelectedDistrict(res[0] || '');
      })
      .catch(console.error);
  }, [selectedState]);

  useEffect(() => {
    if (!selectedDistrict) return;
    fetchBlocks(selectedDistrict)
      .then((res) => {
        setBlocks(res);
        if (!res.includes(selectedBlock)) setSelectedBlock(res[0] || '');
      })
      .catch(console.error);
  }, [selectedDistrict]);

  useEffect(() => {
    if (!selectedBlock) return;
    fetchPanchayats(selectedBlock)
      .then((res) => {
        setPanchayats(res);
        setSelectedPanchayatObj(res[0] || null);
      })
      .catch(console.error);
  }, [selectedBlock]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setSearchQuery(q);
    if (q.length >= 2) {
      searchLocations(q).then(setSearchResults).catch(console.error);
    } else {
      setSearchResults([]);
    }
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
      lat: selectedPanchayatObj.lat ?? 21.9,
      lon: selectedPanchayatObj.lon ?? 77.9,
    });
    navigate('/dashboard');
  };

  const handleReset = () => {
    setSelectedState('Madhya Pradesh');
    setSelectedDistrict('Betul');
    setSelectedBlock('Betul');
  };

  return (
    <div className="max-w-5xl mx-auto p-5 sm:p-6 md:p-8 space-y-6">
      <div className="border-b border-[#E4E9F1] pb-5">
        <div className="flex items-center gap-2 text-xs font-bold text-blue-700 uppercase tracking-wider mb-1">
          <Compass className="h-4 w-4" />
          {lang === 'en' ? 'Administrative Hierarchy' : 'प्रशासनिक पदानुक्रम'}
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          {lang === 'en' ? 'Hyperlocal Location Selector' : 'स्थान का सटीक चयन (राज्य ➔ पंचायत)'}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {stats
            ? `${stats.total_locations.toLocaleString()} mapped panchayats across ${stats.total_states} States/UTs and ${stats.total_districts} districts.`
            : 'Select your State, District, Block, and Gram Panchayat.'}
        </p>
      </div>

      {/* Global Search */}
      <div className="mm-card p-6 rounded-3xl relative">
        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
          {lang === 'en' ? 'Quick Search (All India)' : 'त्वरित खोज (ब्लॉक या गाँव)'}
        </label>
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            className="w-full pl-10 pr-4 py-2.5 bg-[#F6F8FB] border border-[#CBD5E1] rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
            placeholder={lang === 'en' ? "Search 'Betul', 'Anantapur', 'Pune', 'Patna'..." : "उदा. 'Betul', 'Pune', 'Patna' खोजें..."}
            value={searchQuery}
            onChange={handleSearch}
          />
        </div>

        {searchResults.length > 0 && (
          <div className="absolute left-6 right-6 top-[104px] z-20 bg-white border border-[#E4E9F1] rounded-2xl shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100">
            {searchResults.map((item) => (
              <div
                key={item.id}
                onClick={() => applySearchResult(item)}
                className="p-3.5 hover:bg-blue-50 cursor-pointer flex items-center justify-between transition"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {item.block} Block ({item.panchayat})
                  </div>
                  <div className="text-xs text-slate-500">
                    {item.district}, {item.state} •{' '}
                    <span className="font-mono-num text-[11px]">
                      {Number(item.lat).toFixed(2)}°N, {Number(item.lon).toFixed(2)}°E
                    </span>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-blue-600" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cascading Dropdowns */}
      <div className="mm-card p-6 sm:p-8 rounded-3xl space-y-6">
        <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
          {lang === 'en' ? 'Hierarchical Cascading Selector' : 'पदानुक्रमित चयन सूची'}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {[
            { label: lang === 'en' ? '1. State / UT' : '1. राज्य', value: selectedState, onChange: setSelectedState, opts: states.map((s) => ({ v: s, l: s })) },
            { label: lang === 'en' ? '2. District' : '2. ज़िला', value: selectedDistrict, onChange: setSelectedDistrict, opts: districts.map((d) => ({ v: d, l: d })) },
            { label: lang === 'en' ? '3. Block / Tehsil' : '3. ब्लॉक / तहसील', value: selectedBlock, onChange: setSelectedBlock, opts: blocks.map((b) => ({ v: b, l: b })) },
          ].map((f) => (
            <div key={f.label}>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                {f.label}
              </label>
              <select
                className="w-full px-3.5 py-2.5 bg-[#F6F8FB] border border-[#CBD5E1] rounded-xl text-sm font-medium text-slate-900 focus:ring-2 focus:ring-blue-600 focus:bg-white focus:outline-none"
                value={f.value}
                onChange={(e) => f.onChange(e.target.value)}
              >
                {f.opts.map((o) => (
                  <option key={o.v} value={o.v}>{o.l}</option>
                ))}
              </select>
            </div>
          ))}

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              {lang === 'en' ? '4. Gram Panchayat' : '4. ग्राम पंचायत'}
            </label>
            <select
              className="w-full px-3.5 py-2.5 bg-[#F6F8FB] border border-[#CBD5E1] rounded-xl text-sm font-medium text-slate-900 focus:ring-2 focus:ring-blue-600 focus:bg-white focus:outline-none"
              value={selectedPanchayatObj ? selectedPanchayatObj.id : ''}
              onChange={(e) => {
                const target = panchayats.find((p) => String(p.id) === e.target.value);
                setSelectedPanchayatObj(target);
              }}
            >
              {panchayats.map((pan) => (
                <option key={pan.id} value={pan.id}>{pan.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-4 bg-blue-50/70 border border-blue-200/80 rounded-2xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-blue-950 font-semibold">
            <MapPin className="h-4 w-4 text-blue-600 flex-shrink-0" />
            <span>
              {selectedState} → {selectedDistrict} → {selectedBlock} → {selectedPanchayatObj?.name}
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono-num text-[11px]">
            {selectedPanchayatObj?.lat && (
              <span className="bg-white border border-blue-200 text-blue-800 px-2.5 py-0.5 rounded-full font-semibold">
                {Number(selectedPanchayatObj.lat).toFixed(2)}°N, {Number(selectedPanchayatObj.lon).toFixed(2)}°E
              </span>
            )}
            <span className="bg-blue-700 text-white px-2.5 py-0.5 rounded-full font-bold">
              {selectedPanchayatObj?.block_id || 'BLK_00001'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            onClick={handleApply}
            className="flex items-center gap-2 px-6 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm rounded-xl shadow-xs transition cursor-pointer"
          >
            <Check className="h-4 w-4" />
            {lang === 'en' ? 'Apply Location' : 'स्थान लागू करें'}
          </button>
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm border border-[#CBD5E1] rounded-xl transition cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-slate-500" />
            {lang === 'en' ? 'Reset' : 'रीसेट'}
          </button>
          <button
            onClick={() => navigate('/map')}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#F6F8FB] hover:bg-slate-100 border border-[#E4E9F1] text-slate-800 font-semibold text-sm rounded-xl transition ml-auto cursor-pointer"
          >
            <MapIcon className="h-4 w-4 text-blue-600" />
            {lang === 'en' ? 'Pick on Map' : 'नक्शे पर चुनें'}
          </button>
        </div>
      </div>
    </div>
  );
}
