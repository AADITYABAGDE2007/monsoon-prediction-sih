import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { fetchMapData } from '../services/api';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { PageHeader, ErrorState } from '../components/ui/Primitives';
import { Map as MapIcon, ArrowRight, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function HyperlocalMap() {
  const { lang, setLocation } = useApp();
  const navigate = useNavigate();

  const [features, setFeatures] = useState<any[]>([]);
  const [availableDates, setAvailableDates] = useState<any[]>([]);
  const [states, setStates] = useState<string[]>([]);
  const [snapshotDate, setSnapshotDate] = useState('2025-06-27');
  const [selectedState, setSelectedState] = useState('ALL');
  const [selectedRisk, setSelectedRisk] = useState('ALL');
  const [activeLayer, setActiveLayer] = useState<'risk' | 'onset' | 'break'>('risk');
  const [searchText, setSearchText] = useState('');
  const [counts, setCounts] = useState({ HIGH: 0, MODERATE: 0, LOW: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMap = useCallback((dt: string, st: string) => {
    setLoading(true);
    setError(null);
    fetchMapData(dt, st)
      .then((res) => {
        setFeatures(res.features || []);
        setAvailableDates(res.available_dates || []);
        setStates(res.states || []);
        setCounts(res.counts || { HIGH: 0, MODERATE: 0, LOW: 0 });
        setLoading(false);
      })
      .catch(() => {
        setError(lang === 'en' ? 'Unable to load map right now.' : 'अभी नक्शा लोड नहीं हो सका।');
        setLoading(false);
      });
  }, [lang]);

  useEffect(() => {
    loadMap(snapshotDate, selectedState);
  }, [snapshotDate, selectedState, loadMap]);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return features.filter((f) => {
      if (selectedRisk !== 'ALL' && f.risk_level !== selectedRisk) return false;
      if (q && !(f.block.toLowerCase().includes(q) || f.district.toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [features, selectedRisk, searchText]);

  const markerColor = (f: any) => {
    if (activeLayer === 'risk') {
      if (f.risk_level === 'HIGH') return '#B42318';
      if (f.risk_level === 'MODERATE') return '#E5A33D';
      return '#174B37';
    }
    if (activeLayer === 'onset') return f.onset_probability >= 21 ? '#3478B9' : '#B7D4EB';
    return f.break_probability >= 5 ? '#E5A33D' : '#F4DFB4';
  };

  const handleOpenBlock = (f: any) => {
    setLocation({
      id: f.id,
      state: f.state,
      district: f.district,
      block: f.block,
      panchayat: f.panchayat,
      block_id: f.block_id,
      lat: f.lat,
      lon: f.lon,
    });
    navigate('/dashboard');
  };

  return (
    <div className="p-5 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-5">
      <PageHeader
        eyebrow={lang === 'en' ? 'Regional View' : 'क्षेत्रीय दृश्य'}
        title={lang === 'en' ? 'Weather & Risk Map' : 'मौसम एवं जोखिम नक्शा'}
        subtitle={
          lang === 'en'
            ? `${filtered.length.toLocaleString()} blocks shown — click any dot to open forecast`
            : `${filtered.length.toLocaleString()} ब्लॉक — पूर्वानुमान देखने के लिए किसी भी बिंदु पर क्लिक करें`
        }
        icon={MapIcon}
      />

      {/* Filter Toolbar */}
      <div className="mm-card rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="h-4 w-4 text-[#61746A] absolute left-3 top-2.5" />
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={lang === 'en' ? 'Search block or district...' : 'ब्लॉक या ज़िला खोजें...'}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#F7F9F6] border border-[#C8D4CA] text-xs focus:ring-2 focus:ring-[#174B37] focus:outline-none"
          />
        </div>

        <select
          value={snapshotDate}
          onChange={(e) => setSnapshotDate(e.target.value)}
          className="text-xs font-semibold bg-[#F7F9F6] border border-[#C8D4CA] rounded-xl px-3 py-1.5"
        >
          {(availableDates.length ? availableDates : [
            { date: '2025-06-21', label: '21 Jun 2025' },
            { date: '2025-06-27', label: '27 Jun 2025' },
            { date: '2025-09-30', label: '30 Sep 2025' },
          ]).map((d) => <option key={d.date} value={d.date}>{d.label}</option>)}
        </select>

        <select
          value={selectedState}
          onChange={(e) => setSelectedState(e.target.value)}
          className="text-xs font-semibold bg-[#F7F9F6] border border-[#C8D4CA] rounded-xl px-3 py-1.5"
        >
          <option value="ALL">{lang === 'en' ? 'All States' : 'सभी राज्य'}</option>
          {states.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        <select
          value={selectedRisk}
          onChange={(e) => setSelectedRisk(e.target.value)}
          className="text-xs font-semibold bg-[#F7F9F6] border border-[#C8D4CA] rounded-xl px-3 py-1.5"
        >
          <option value="ALL">{lang === 'en' ? `All Levels (${features.length})` : `सभी स्तर (${features.length})`}</option>
          <option value="HIGH">{lang === 'en' ? `High (${counts.HIGH})` : `उच्च (${counts.HIGH})`}</option>
          <option value="MODERATE">{lang === 'en' ? `Moderate (${counts.MODERATE})` : `मध्यम (${counts.MODERATE})`}</option>
          <option value="LOW">{lang === 'en' ? `Low (${counts.LOW})` : `कम (${counts.LOW})`}</option>
        </select>

        <div className="flex bg-[#F0F4F1] p-1 border border-[#E1E8E2] text-xs font-bold gap-1">
          {([
            ['risk', lang === 'en' ? 'Risk' : 'जोखिम'],
            ['onset', lang === 'en' ? 'Onset' : 'आगमन'],
            ['break', lang === 'en' ? 'Dry Spell' : 'सूखा'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setActiveLayer(id)}
              className={`px-3 py-1 cursor-pointer ${
                activeLayer === id ? 'mm-btn-primary' : 'mm-btn-outline'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Map */}
      <div className="mm-card rounded-2xl overflow-hidden h-[68vh] relative">
        {loading ? (
          <div className="h-full flex items-center justify-center bg-[#F7F9F6] text-xs font-semibold text-[#174B37]">
            {lang === 'en' ? 'Loading map...' : 'नक्शा लोड हो रहा है...'}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => loadMap(snapshotDate, selectedState)} />
        ) : (
          <MapContainer
            center={[22.5, 79.0]}
            zoom={5}
            maxZoom={16}
            preferCanvas={true}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution="Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
              maxZoom={16}
            />
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
              maxZoom={16}
            />
            {filtered.map((f) => (
              <CircleMarker
                key={f.id}
                center={[f.lat, f.lon]}
                radius={5.5}
                pathOptions={{
                  fillColor: markerColor(f),
                  color: '#ffffff',
                  weight: 1,
                  fillOpacity: 0.88,
                }}
              >
                <Popup>
                  <div className="min-w-[205px] space-y-2">
                    <div className="border-b border-[#E1E8E2] pb-2">
                      <div className="text-sm font-extrabold text-[#14241D]">{f.block}</div>
                      <div className="text-[11px] text-[#61746A]">{f.district}, {f.state}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-[#EBF3FA] p-2 rounded-lg">
                        <span className="text-[10px] text-[#245A8E] block font-bold">
                          {lang === 'en' ? 'ONSET' : 'आगमन'}
                        </span>
                        <span className="text-sm font-extrabold text-[#1D466E] font-mono-num">{f.onset_probability}%</span>
                      </div>
                      <div className="bg-[#FDF4E3] p-2 rounded-lg">
                        <span className="text-[10px] text-[#8F5D10] block font-bold">
                          {lang === 'en' ? 'DRY SPELL' : 'सूखा'}
                        </span>
                        <span className="text-sm font-extrabold text-[#70480B] font-mono-num">{f.break_probability}%</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleOpenBlock(f)}
                      className="w-full py-2 mm-btn-primary text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>{lang === 'en' ? 'Open Forecast' : 'पूर्वानुमान देखें'}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        )}

        {/* Map Legend */}
        <div className="absolute bottom-4 right-4 z-[1000] bg-white/95 backdrop-blur-sm p-3.5 rounded-xl border border-[#E1E8E2] shadow-md text-xs space-y-1.5">
          <div className="font-extrabold text-[#14241D] uppercase tracking-wider text-[10px]">
            {activeLayer === 'risk'
              ? lang === 'en' ? 'Risk Level' : 'जोखिम स्तर'
              : activeLayer === 'onset'
              ? lang === 'en' ? 'Onset Chance' : 'आगमन संभावना'
              : lang === 'en' ? 'Dry-Spell Risk' : 'सूखा जोखिम'}
          </div>
          {activeLayer === 'risk' ? (
            <>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#174B37]" /><span>{lang === 'en' ? 'Low' : 'कम'}</span></div>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#E5A33D]" /><span>{lang === 'en' ? 'Moderate' : 'मध्यम'}</span></div>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#B42318]" /><span>{lang === 'en' ? 'High' : 'उच्च'}</span></div>
            </>
          ) : activeLayer === 'onset' ? (
            <>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#3478B9]" /><span>{lang === 'en' ? 'Likely' : 'संभावना अधिक'}</span></div>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#B7D4EB]" /><span>{lang === 'en' ? 'Low chance' : 'कम संभावना'}</span></div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#E5A33D]" /><span>{lang === 'en' ? 'Watch' : 'सावधान'}</span></div>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#F4DFB4]" /><span>{lang === 'en' ? 'Normal' : 'सामान्य'}</span></div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
