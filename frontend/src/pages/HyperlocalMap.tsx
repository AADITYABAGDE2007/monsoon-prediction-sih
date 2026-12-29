import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useApp, type LocationInfo } from '../context/AppContext';
import { fetchMapData, geocodeLocations, reverseGeocodeLocation } from '../services/api';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Marker,
  Popup,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { PageHeader, ErrorState } from '../components/ui/Primitives';
import {
  Map as MapIcon,
  ArrowRight,
  Search,
  LocateFixed,
  Loader2,
  MapPin,
  Check,
  X,
  ArrowLeft,
  Layers,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';

type BasemapStyle = 'street' | 'satellite';

const PIN_ICON = L.divIcon({
  className: '',
  html: `
    <div style="width:32px;height:40px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.35));">
      <svg width="32" height="40" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M16 0C7.163 0 0 7.163 0 16C0 27.6 16 40 16 40C16 40 32 27.6 32 16C32 7.163 24.837 0 16 0Z" fill="#B42318"/>
        <path d="M16 1.5C7.992 1.5 1.5 7.992 1.5 16C1.5 26.2 14.3 36.7 16 38.05C17.7 36.7 30.5 26.2 30.5 16C30.5 7.992 24.008 1.5 16 1.5Z" stroke="#FFFFFF" stroke-width="2"/>
        <circle cx="16" cy="15.5" r="5.5" fill="#FFFFFF"/>
      </svg>
    </div>
  `,
  iconSize: [32, 40],
  iconAnchor: [16, 40],
  popupAnchor: [0, -36],
});

function MapBehavior({
  flyTarget,
  onMapClick,
}: {
  flyTarget: { lat: number; lon: number; zoom: number; ts: number } | null;
  onMapClick: (lat: number, lon: number) => void;
}) {
  const map = useMap();

  // Keep tiles crisp whenever sidebar collapses/expands or viewport resizes
  useEffect(() => {
    const container = map.getContainer();
    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [map]);

  // Smooth fly when GPS or selection requests a recenter
  useEffect(() => {
    if (!flyTarget) return;
    map.flyTo([flyTarget.lat, flyTarget.lon], flyTarget.zoom, { duration: 0.7 });
  }, [flyTarget, map]);

  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });

  return null;
}

export default function HyperlocalMap() {
  const { lang, location, setLocation } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isPickMode = searchParams.get('pick') === '1';

  const [features, setFeatures] = useState<any[]>([]);
  const [availableDates, setAvailableDates] = useState<any[]>([]);
  const [states, setStates] = useState<string[]>([]);
  const [snapshotDate, setSnapshotDate] = useState('2025-06-27');
  const [selectedState, setSelectedState] = useState('ALL');
  const [selectedRisk, setSelectedRisk] = useState('ALL');
  const [activeLayer, setActiveLayer] = useState<'risk' | 'onset' | 'break'>('risk');
  const [basemap, setBasemap] = useState<BasemapStyle>('street');
  const [searchText, setSearchText] = useState('');
  const [counts, setCounts] = useState({ HIGH: 0, MODERATE: 0, LOW: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Interactive pin selection state
  const [pickedCoords, setPickedCoords] = useState<[number, number] | null>(
    isPickMode ? [location.lat, location.lon] : null
  );
  const [pickedBlock, setPickedBlock] = useState<LocationInfo | null>(
    isPickMode ? location : null
  );
  const [pickedDistanceKm, setPickedDistanceKm] = useState<number | null>(null);
  const [resolvingPin, setResolvingPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [flyTarget, setFlyTarget] = useState<{ lat: number; lon: number; zoom: number; ts: number } | null>(null);

  // Live village search dropdown on map
  const [geoSuggestions, setGeoSuggestions] = useState<any[]>([]);
  const [searchingGeo, setSearchingGeo] = useState(false);
  const geoTimerRef = useRef<number | null>(null);

  // Prevent canvas CircleMarker clicks from also triggering underlying map click
  const lastMarkerClickRef = useRef<number>(0);

  useEffect(() => {
    if (geoTimerRef.current) window.clearTimeout(geoTimerRef.current);
    const q = searchText.trim();
    if (q.length < 2) {
      setGeoSuggestions([]);
      setSearchingGeo(false);
      return;
    }
    setSearchingGeo(true);
    geoTimerRef.current = window.setTimeout(() => {
      geocodeLocations(q)
        .then((res) => setGeoSuggestions(res || []))
        .catch(() => setGeoSuggestions([]))
        .finally(() => setSearchingGeo(false));
    }, 450);
    return () => {
      if (geoTimerRef.current) window.clearTimeout(geoTimerRef.current);
    };
  }, [searchText]);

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
      if (q && !(f.block.toLowerCase().includes(q) || f.district.toLowerCase().includes(q) || f.state.toLowerCase().includes(q))) {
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
    if (activeLayer === 'onset') return f.onset_probability >= 21 ? '#2466A8' : '#A9CBEB';
    return f.break_probability >= 5 ? '#D98E1F' : '#F3DCAC';
  };

  const resolveNearestAt = useCallback(
    async (lat: number, lon: number, zoomLevel?: number) => {
      setPickedCoords([lat, lon]);
      setResolvingPin(true);
      setPinError(null);
      if (zoomLevel) {
        setFlyTarget({ lat, lon, zoom: zoomLevel, ts: Date.now() });
      }
      try {
        const res = await reverseGeocodeLocation(lat, lon);
        if (res?.location) {
          const loc = res.location;
          setPickedBlock({
            id: Number(loc.id ?? 0),
            state: loc.state,
            district: loc.district,
            block: loc.block,
            panchayat: loc.panchayat,
            block_id: loc.block_id,
            lat: Number(loc.lat),
            lon: Number(loc.lon),
          });
          setPickedDistanceKm(Number(res.distance_km ?? 0));
        }
      } catch {
        setPinError(
          lang === 'en'
            ? 'Could not identify this place right now. Try clicking another spot.'
            : 'अभी इस स्थान की पहचान नहीं हो सकी। कृपया दूसरी जगह चुनें।'
        );
      } finally {
        setResolvingPin(false);
      }
    },
    [lang]
  );

  const handleMapClick = useCallback(
    (lat: number, lon: number) => {
      if (Date.now() - lastMarkerClickRef.current < 200) return;
      resolveNearestAt(lat, lon);
    },
    [resolveNearestAt]
  );

  const handleSelectDot = (f: any) => {
    lastMarkerClickRef.current = Date.now();
    setPinError(null);
    setPickedCoords([Number(f.lat), Number(f.lon)]);
    setPickedBlock({
      id: f.id,
      state: f.state,
      district: f.district,
      block: f.block,
      panchayat: f.panchayat,
      block_id: f.block_id,
      lat: Number(f.lat),
      lon: Number(f.lon),
    });
    setPickedDistanceKm(0);
  };

  const handleConfirmLocation = (loc: LocationInfo) => {
    setLocation(loc);
    navigate('/dashboard');
  };

  const handleLocateMe = () => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      setPinError(
        lang === 'en'
          ? 'Location service is not supported on this browser.'
          : 'इस ब्राउज़र में लोकेशन सेवा उपलब्ध नहीं है।'
      );
      return;
    }
    setLocatingGps(true);
    setPinError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingGps(false);
        resolveNearestAt(pos.coords.latitude, pos.coords.longitude, 10);
      },
      (err) => {
        setLocatingGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setPinError(
            lang === 'en'
              ? 'Location permission denied. Allow location access in your browser or device.'
              : 'लोकेशन अनुमति बंद है। कृपया मोबाइल या ब्राउज़र में लोकेशन चालू करें।'
          );
        } else {
          setPinError(
            lang === 'en'
              ? 'Could not read your device GPS location right now.'
              : 'अभी आपके डिवाइस की GPS लोकेशन नहीं मिल सकी।'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  };

  const handleSelectGeoSuggestion = (item: any) => {
    const loc: LocationInfo = {
      id: Number(item.id ?? 0),
      state: item.state,
      district: item.district,
      block: item.block,
      panchayat: item.panchayat,
      block_id: item.block_id,
      lat: Number(item.lat),
      lon: Number(item.lon),
    };
    setPickedCoords([loc.lat, loc.lon]);
    setPickedBlock(loc);
    setPickedDistanceKm(0);
    setPinError(null);
    setGeoSuggestions([]);
    setSearchText(item.panchayat);
    setFlyTarget({ lat: loc.lat, lon: loc.lon, zoom: 12, ts: Date.now() });
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (geoSuggestions.length > 0) {
        handleSelectGeoSuggestion(geoSuggestions[0]);
      } else if (filtered.length > 0) {
        const top = filtered[0];
        handleSelectDot(top);
        setFlyTarget({ lat: Number(top.lat), lon: Number(top.lon), zoom: 10, ts: Date.now() });
      }
    }
  };

  const initialCenter: [number, number] = isPickMode ? [location.lat, location.lon] : [22.5, 79.0];
  const initialZoom = isPickMode ? 7 : 5;

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-4">
      <PageHeader
        eyebrow={isPickMode ? (lang === 'en' ? 'Choose Location' : 'स्थान चयन') : (lang === 'en' ? 'Regional View' : 'क्षेत्रीय दृश्य')}
        title={
          isPickMode
            ? lang === 'en' ? 'Pick Your Location on Map' : 'नक्शे पर अपना स्थान चुनें'
            : lang === 'en' ? 'Weather & Risk Map' : 'मौसम एवं जोखिम नक्शा'
        }
        subtitle={
          isPickMode
            ? lang === 'en'
              ? 'Tap anywhere on the map or click a block dot to drop a pin, then confirm.'
              : 'नक्शे पर कहीं भी क्लिक करें या किसी बिंदु पर टैप करके पिन लगाएं और पुष्टि करें।'
            : lang === 'en'
            ? `${filtered.length.toLocaleString()} blocks shown — click anywhere on the map to pick a location`
            : `${filtered.length.toLocaleString()} ब्लॉक — किसी भी जगह क्लिक करके अपना स्थान चुनें`
        }
        icon={MapIcon}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isPickMode && (
              <button
                type="button"
                onClick={() => navigate('/location')}
                className="mm-btn-outline px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{lang === 'en' ? 'Back' : 'वापस'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={locatingGps}
              className="mm-btn-primary px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {locatingGps ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
              <span>
                {locatingGps
                  ? lang === 'en' ? 'Finding...' : 'खोज रहे हैं...'
                  : lang === 'en' ? 'My Location' : 'मेरी लोकेशन'}
              </span>
            </button>
          </div>
        }
      />

      {/* Filter Toolbar */}
      <div className="mm-card p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-[#61746A] absolute left-3 top-2.5" />
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder={
              lang === 'en'
                ? 'Search any village, e.g. Sawajpani, Pandhurna...'
                : 'कोई भी गाँव खोजें, जैसे Sawajpani, Pandhurna...'
            }
            className="w-full pl-9 pr-8 py-2 bg-[#F7F9F6] border border-[#C8D4CA] text-xs focus:ring-2 focus:ring-[#174B37] focus:bg-white focus:outline-none"
          />
          {searchingGeo && (
            <Loader2 className="h-3.5 w-3.5 text-[#174B37] animate-spin absolute right-2.5 top-2.5" />
          )}
          {geoSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 z-[1200] bg-white border border-[#C8D4CA] shadow-xl max-h-64 overflow-y-auto divide-y divide-[#E1E8E2]">
              {geoSuggestions.map((item, idx) => (
                <button
                  key={`${item.block_id}-${idx}`}
                  type="button"
                  onClick={() => handleSelectGeoSuggestion(item)}
                  className="w-full text-left px-3 py-2.5 hover:bg-[#EAF4ED] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#14241D] truncate">
                      {item.panchayat}
                      {item.block && item.block.toLowerCase() !== item.panchayat.toLowerCase()
                        ? ` (${item.block})`
                        : ''}
                    </div>
                    <div className="text-[11px] text-[#61746A] truncate">
                      {item.district}, {item.state}
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-[#174B37] flex-shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        <select
          value={snapshotDate}
          onChange={(e) => setSnapshotDate(e.target.value)}
          className="text-xs font-semibold bg-[#F7F9F6] border border-[#C8D4CA] px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#174B37]"
        >
          {(availableDates.length
            ? availableDates
            : [
                { date: '2025-06-21', label: '21 Jun 2025' },
                { date: '2025-06-27', label: '27 Jun 2025' },
                { date: '2025-09-30', label: '30 Sep 2025' },
              ]
          ).map((d) => (
            <option key={d.date} value={d.date}>
              {d.label}
            </option>
          ))}
        </select>

        <select
          value={selectedState}
          onChange={(e) => setSelectedState(e.target.value)}
          className="text-xs font-semibold bg-[#F7F9F6] border border-[#C8D4CA] px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#174B37]"
        >
          <option value="ALL">{lang === 'en' ? 'All States' : 'सभी राज्य'}</option>
          {states.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={selectedRisk}
          onChange={(e) => setSelectedRisk(e.target.value)}
          className="text-xs font-semibold bg-[#F7F9F6] border border-[#C8D4CA] px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#174B37]"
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

      {/* Interactive Map */}
      <div
        className={`mm-card overflow-hidden h-[70vh] min-h-[460px] relative ${
          isPickMode ? '[&_.leaflet-container]:cursor-crosshair' : ''
        }`}
      >
        {loading ? (
          <div className="h-full flex items-center justify-center bg-[#F7F9F6] text-xs font-semibold text-[#174B37]">
            {lang === 'en' ? 'Loading map...' : 'नक्शा लोड हो रहा है...'}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => loadMap(snapshotDate, selectedState)} />
        ) : (
          <MapContainer
            center={initialCenter}
            zoom={initialZoom}
            maxZoom={19}
            preferCanvas={true}
            style={{ height: '100%', width: '100%' }}
          >
            <MapBehavior flyTarget={flyTarget} onMapClick={handleMapClick} />

            {/* Google-Maps-style Street or Satellite basemap (keyless Esri ArcGIS) */}
            {basemap === 'street' ? (
              <TileLayer
                key="street"
                attribution="Tiles &copy; Esri &middot; Places &copy; OpenStreetMap"
                url="https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
                maxNativeZoom={18}
                maxZoom={19}
              />
            ) : (
              <>
                <TileLayer
                  key="satellite-base"
                  attribution="Tiles &copy; Esri &middot; Places &copy; OpenStreetMap"
                  url="https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                  maxNativeZoom={18}
                  maxZoom={19}
                />
                <TileLayer
                  key="satellite-labels"
                  url="https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
                  maxNativeZoom={18}
                  maxZoom={19}
                  zIndex={250}
                />
              </>
            )}

            {/* Block dots */}
            {filtered.map((f) => {
              const isSelected = pickedBlock && Number(pickedBlock.id) === Number(f.id);
              return (
                <CircleMarker
                  key={f.id}
                  center={[f.lat, f.lon]}
                  radius={isSelected ? 9 : 6}
                  eventHandlers={{
                    click: () => handleSelectDot(f),
                  }}
                  pathOptions={{
                    fillColor: markerColor(f),
                    color: isSelected ? '#14241D' : '#ffffff',
                    weight: isSelected ? 2.5 : 1.5,
                    fillOpacity: 0.92,
                  }}
                >
                  <Popup>
                    <div className="min-w-[210px] space-y-2.5">
                      <div className="border-b border-[#E1E8E2] pb-2">
                        <div className="text-sm font-extrabold text-[#14241D]">{f.block}</div>
                        <div className="text-[11px] text-[#61746A]">
                          {f.district}, {f.state}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-[#EBF3FA] p-2 border border-[#C5DCEF]">
                          <span className="text-[10px] text-[#245A8E] block font-bold">
                            {lang === 'en' ? 'ONSET' : 'आगमन'}
                          </span>
                          <span className="text-sm font-extrabold text-[#1D466E] font-mono-num">
                            {f.onset_probability}%
                          </span>
                        </div>
                        <div className="bg-[#FDF4E3] p-2 border border-[#F0D4A0]">
                          <span className="text-[10px] text-[#8F5D10] block font-bold">
                            {lang === 'en' ? 'DRY SPELL' : 'सूखा'}
                          </span>
                          <span className="text-sm font-extrabold text-[#70480B] font-mono-num">
                            {f.break_probability}%
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() =>
                          handleConfirmLocation({
                            id: f.id,
                            state: f.state,
                            district: f.district,
                            block: f.block,
                            panchayat: f.panchayat,
                            block_id: f.block_id,
                            lat: Number(f.lat),
                            lon: Number(f.lon),
                          })
                        }
                        className="w-full py-2 mm-btn-primary text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {isPickMode ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>{lang === 'en' ? 'Choose This Location' : 'यह स्थान चुनें'}</span>
                          </>
                        ) : (
                          <>
                            <span>{lang === 'en' ? 'Open Forecast' : 'पूर्वानुमान देखें'}</span>
                            <ArrowRight className="h-3 w-3" />
                          </>
                        )}
                      </button>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}

            {/* Dropped selection pin */}
            {pickedCoords && <Marker position={pickedCoords} icon={PIN_ICON} />}
          </MapContainer>
        )}

        {/* Map / Satellite Switcher (top-right, Google Maps style) */}
        <div className="absolute top-3 right-3 z-[1000] bg-white border border-[#C8D4CA] shadow-md p-1 flex items-center gap-1">
          <Layers className="h-3.5 w-3.5 text-[#61746A] mx-1 hidden sm:block" />
          <button
            type="button"
            onClick={() => setBasemap('street')}
            className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
              basemap === 'street' ? 'mm-btn-primary' : 'mm-btn-outline'
            }`}
          >
            {lang === 'en' ? 'Map' : 'नक्शा'}
          </button>
          <button
            type="button"
            onClick={() => setBasemap('satellite')}
            className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
              basemap === 'satellite' ? 'mm-btn-primary' : 'mm-btn-outline'
            }`}
          >
            {lang === 'en' ? 'Satellite' : 'सैटेलाइट'}
          </button>
        </div>

        {/* Map Legend (desktop/tablet bottom-right) */}
        <div className="hidden sm:block absolute bottom-3 right-3 z-[1000] bg-white/95 backdrop-blur-sm p-3 border border-[#C8D4CA] shadow-md text-xs space-y-1.5">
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
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#2466A8]" /><span>{lang === 'en' ? 'Likely' : 'संभावना अधिक'}</span></div>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#A9CBEB]" /><span>{lang === 'en' ? 'Low chance' : 'कम संभावना'}</span></div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#D98E1F]" /><span>{lang === 'en' ? 'Watch' : 'सावधान'}</span></div>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#F3DCAC]" /><span>{lang === 'en' ? 'Normal' : 'सामान्य'}</span></div>
            </>
          )}
        </div>

        {/* Desktop floating selection card */}
        {(pickedCoords || pinError) && (
          <div className="hidden sm:block absolute bottom-3 left-3 w-[370px] z-[1000] bg-white border-2 border-[#174B37] shadow-xl p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                <MapPin className="h-4 w-4 text-[#B42318] flex-shrink-0 mt-0.5" />
                <div className="min-w-0">
                  {resolvingPin ? (
                    <div className="text-xs font-semibold text-[#174B37] inline-flex items-center gap-1.5">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>{lang === 'en' ? 'Finding nearest block...' : 'नजदीकी ब्लॉक खोज रहे हैं...'}</span>
                    </div>
                  ) : pinError ? (
                    <div className="text-xs font-semibold text-[#B42318]">{pinError}</div>
                  ) : pickedBlock ? (
                    <>
                      <div className="text-sm font-extrabold text-[#14241D] truncate">
                        {pickedBlock.block}
                      </div>
                      <div className="text-xs text-[#61746A] truncate">
                        {pickedBlock.panchayat} · {pickedBlock.district}, {pickedBlock.state}
                      </div>
                      <div className="text-[11px] font-mono-num text-[#3B4F45] mt-0.5">
                        {pickedCoords
                          ? `${pickedCoords[0].toFixed(3)}°N, ${pickedCoords[1].toFixed(3)}°E`
                          : ''}
                        {pickedDistanceKm !== null && pickedDistanceKm > 0
                          ? ` · ${pickedDistanceKm} km ${lang === 'en' ? 'from pin' : 'पिन से दूर'}`
                          : ''}
                      </div>
                    </>
                  ) : null}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPickedCoords(null);
                  setPickedBlock(null);
                  setPinError(null);
                }}
                className="mm-btn-outline p-1 cursor-pointer flex-shrink-0"
                aria-label={lang === 'en' ? 'Clear selection' : 'चयन हटाएं'}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {pickedBlock && !resolvingPin && !pinError && (
              <button
                type="button"
                onClick={() => handleConfirmLocation(pickedBlock)}
                className="w-full mm-btn-primary py-2 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>
                  {isPickMode
                    ? lang === 'en' ? 'Confirm Location' : 'यह स्थान चुनें'
                    : lang === 'en' ? 'Select & View Forecast' : 'चुनें और पूर्वानुमान देखें'}
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Mobile selection card docked cleanly below map (no overlap with menu trigger) */}
      {(pickedCoords || pinError) && (
        <div className="sm:hidden bg-white border-2 border-[#174B37] shadow-md p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <MapPin className="h-4 w-4 text-[#B42318] flex-shrink-0 mt-0.5" />
              <div className="min-w-0">
                {resolvingPin ? (
                  <div className="text-xs font-semibold text-[#174B37] inline-flex items-center gap-1.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>{lang === 'en' ? 'Finding nearest block...' : 'नजदीकी ब्लॉक खोज रहे हैं...'}</span>
                  </div>
                ) : pinError ? (
                  <div className="text-xs font-semibold text-[#B42318]">{pinError}</div>
                ) : pickedBlock ? (
                  <>
                    <div className="text-sm font-extrabold text-[#14241D] truncate">
                      {pickedBlock.block}
                    </div>
                    <div className="text-xs text-[#61746A] truncate">
                      {pickedBlock.panchayat} · {pickedBlock.district}, {pickedBlock.state}
                    </div>
                    <div className="text-[11px] font-mono-num text-[#3B4F45] mt-0.5">
                      {pickedCoords
                        ? `${pickedCoords[0].toFixed(3)}°N, ${pickedCoords[1].toFixed(3)}°E`
                        : ''}
                      {pickedDistanceKm !== null && pickedDistanceKm > 0
                        ? ` · ${pickedDistanceKm} km ${lang === 'en' ? 'from pin' : 'पिन से दूर'}`
                        : ''}
                    </div>
                  </>
                ) : null}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setPickedCoords(null);
                setPickedBlock(null);
                setPinError(null);
              }}
              className="mm-btn-outline p-1 cursor-pointer flex-shrink-0"
              aria-label={lang === 'en' ? 'Clear selection' : 'चयन हटाएं'}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {pickedBlock && !resolvingPin && !pinError && (
            <button
              type="button"
              onClick={() => handleConfirmLocation(pickedBlock)}
              className="w-full mm-btn-primary py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              <span>
                {isPickMode
                  ? lang === 'en' ? 'Confirm Location' : 'यह स्थान चुनें'
                  : lang === 'en' ? 'Select & View Forecast' : 'चुनें और पूर्वानुमान देखें'}
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
