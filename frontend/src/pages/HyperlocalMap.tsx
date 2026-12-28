import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { fetchMapData } from '../services/api';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Map as MapIcon, ArrowRight, RefreshCw, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function HyperlocalMap() {
  const { lang, setLocation } = useApp();
  const navigate = useNavigate();

  const [features, setFeatures] = useState<any[]>([]);
  const [availableDates, setAvailableDates] = useState<any[]>([]);
  const [snapshotDate, setSnapshotDate] = useState<string>('2025-06-27');
  const [snapshotLabel, setSnapshotLabel] = useState<string>('');
  const [counts, setCounts] = useState<{ HIGH: number; MODERATE: number; LOW: number }>({ HIGH: 0, MODERATE: 0, LOW: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRisk, setSelectedRisk] = useState<string>('ALL');
  const [activeLayer, setActiveLayer] = useState<string>('risk');

  const loadMap = useCallback((targetDate: string) => {
    setLoading(true);
    setError(null);
    fetchMapData(targetDate)
      .then((res) => {
        setFeatures(res.features || []);
        setAvailableDates(res.available_dates || []);
        setSnapshotLabel(res.snapshot_label || targetDate);
        setCounts(res.counts || { HIGH: 0, MODERATE: 0, LOW: 0 });
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError('Unable to load block risk map data.');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadMap(snapshotDate);
  }, [snapshotDate, loadMap]);

  const filteredFeatures = features.filter((f) => {
    if (selectedRisk === 'ALL') return true;
    return f.risk_level === selectedRisk;
  });

  const getMarkerColor = (f: any) => {
    if (activeLayer === 'risk') {
      if (f.risk_level === 'HIGH') return '#dc2626';
      if (f.risk_level === 'MODERATE') return '#d97706';
      return '#059669';
    }
    if (activeLayer === 'onset') {
      return f.onset_probability >= 21 ? '#1d4ed8' : '#93c5fd';
    }
    return f.break_probability >= 5 ? '#d97706' : '#fcd34d';
  };

  const handleSelectLocation = (f: any) => {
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
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E4E9F1] pb-5">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5 mb-1">
            <MapIcon className="h-4 w-4" />
            {lang === 'en' ? 'Spatial Block Intelligence' : 'भू-स्थानिक हाइपरलोकल नक्शा'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {lang === 'en' ? 'Hyperlocal Monsoon Risk Map' : 'हाइपरलोकल मानसून जोखिम नक्शा'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real calibrated XGBoost snapshot • {snapshotLabel || snapshotDate} • {features.length} mapped blocks
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Snapshot selector */}
          <select
            value={snapshotDate}
            onChange={(e) => setSnapshotDate(e.target.value)}
            className="text-xs font-semibold bg-white border border-[#CBD5E1] rounded-xl px-3 py-2 text-slate-800 shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {availableDates.length > 0 ? (
              availableDates.map((d) => (
                <option key={d.date} value={d.date}>{d.label}</option>
              ))
            ) : (
              <>
                <option value="2025-06-21">Onset Peak (21 Jun 2025)</option>
                <option value="2025-06-27">Break Peak (27 Jun 2025)</option>
                <option value="2025-09-30">Retreat (30 Sep 2025)</option>
              </>
            )}
          </select>

          {/* Layer toggle */}
          <div className="flex bg-white p-1 rounded-xl border border-[#E4E9F1] text-xs font-bold">
            {[
              { id: 'risk', label: 'Risk' },
              { id: 'onset', label: 'Onset 7d' },
              { id: 'break', label: 'Break 7d' },
            ].map((lyr) => (
              <button
                key={lyr.id}
                onClick={() => setActiveLayer(lyr.id)}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  activeLayer === lyr.id
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lyr.label}
              </button>
            ))}
          </div>

          <select
            value={selectedRisk}
            onChange={(e) => setSelectedRisk(e.target.value)}
            className="text-xs font-semibold bg-white border border-[#CBD5E1] rounded-xl px-3 py-2 text-slate-800 shadow-2xs focus:outline-none"
          >
            <option value="ALL">All Levels ({features.length})</option>
            <option value="HIGH">High / Alert ({counts.HIGH})</option>
            <option value="MODERATE">Moderate ({counts.MODERATE})</option>
            <option value="LOW">Low ({counts.LOW})</option>
          </select>
        </div>
      </div>

      {/* Summary Chips */}
      <div className="grid grid-cols-3 gap-3 max-w-xl">
        <div className="mm-card rounded-2xl px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-red-700">High / Red-Orange</span>
          <span className="text-base font-extrabold text-slate-900 font-mono-num">{counts.HIGH}</span>
        </div>
        <div className="mm-card rounded-2xl px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-amber-700">Moderate / Yellow</span>
          <span className="text-base font-extrabold text-slate-900 font-mono-num">{counts.MODERATE}</span>
        </div>
        <div className="mm-card rounded-2xl px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-emerald-700">Low / Green</span>
          <span className="text-base font-extrabold text-slate-900 font-mono-num">{counts.LOW}</span>
        </div>
      </div>

      {/* Light CARTO Positron Map */}
      <div className="mm-card rounded-3xl overflow-hidden h-[66vh] relative">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full space-y-2 bg-[#FAFBFD]">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-semibold text-slate-500">Loading real block predictions...</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-full space-y-3 bg-[#FAFBFD]">
            <AlertCircle className="h-7 w-7 text-red-500" />
            <p className="text-sm text-slate-600">{error}</p>
            <button
              onClick={() => loadMap(snapshotDate)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </button>
          </div>
        ) : (
          <MapContainer center={[22.5, 79.0]} zoom={5} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            />
            {filteredFeatures.map((f) => (
              <CircleMarker
                key={f.id}
                center={[f.lat, f.lon]}
                radius={6}
                pathOptions={{
                  fillColor: getMarkerColor(f),
                  color: '#ffffff',
                  weight: 1.2,
                  fillOpacity: 0.85,
                }}
              >
                <Popup>
                  <div className="min-w-[205px] space-y-2">
                    <div className="border-b border-slate-100 pb-2">
                      <div className="text-sm font-extrabold text-slate-900">{f.block} Block</div>
                      <div className="text-[11px] text-slate-500">{f.district}, {f.state} • {f.block_id}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-[#F6F8FB] p-2 rounded-lg">
                        <span className="text-[10px] text-slate-400 block font-bold">ONSET 7D</span>
                        <span className="text-sm font-extrabold text-blue-700 font-mono-num">{f.onset_probability}%</span>
                      </div>
                      <div className="bg-[#F6F8FB] p-2 rounded-lg">
                        <span className="text-[10px] text-slate-400 block font-bold">BREAK 7D</span>
                        <span className="text-sm font-extrabold text-amber-700 font-mono-num">{f.break_probability}%</span>
                      </div>
                      <div className="bg-[#F6F8FB] p-2 rounded-lg col-span-2 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400 font-bold">ALERT LEVEL</span>
                        <span className="text-xs font-extrabold text-slate-800">{f.alert_level} ({f.combined_risk}%)</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleSelectLocation(f)}
                      className="w-full flex items-center justify-center gap-1.5 py-2 bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs rounded-lg transition cursor-pointer"
                    >
                      <span>Open Live Dashboard</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        )}

        {/* Light Floating Legend */}
        <div className="absolute bottom-5 right-5 z-[1000] bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-[#E4E9F1] shadow-lg text-xs space-y-1.5">
          <div className="font-extrabold text-slate-900 uppercase tracking-wider text-[10px]">
            {activeLayer === 'risk' ? 'Alert Level' : activeLayer === 'onset' ? 'Onset Threshold (21%)' : 'Break Threshold (5%)'}
          </div>
          {activeLayer === 'risk' ? (
            <>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /><span className="text-slate-600">Low (GREEN)</span></div>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /><span className="text-slate-600">Moderate (YELLOW)</span></div>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-red-600" /><span className="text-slate-600">High (ORANGE / RED)</span></div>
            </>
          ) : activeLayer === 'onset' ? (
            <>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-blue-700" /><span className="text-slate-600">≥ 21% Onset Signal</span></div>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-blue-300" /><span className="text-slate-600">&lt; 21% Below Threshold</span></div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-amber-600" /><span className="text-slate-600">≥ 5% Break Signal</span></div>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-amber-300" /><span className="text-slate-600">&lt; 5% Low Risk</span></div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
