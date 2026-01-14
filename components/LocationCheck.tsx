import React, { useEffect, useState, useRef } from 'react';
import { MapPin, Navigation, ArrowLeft, Loader2, CheckCircle, XCircle, ExternalLink, AlertTriangle, Target, ChevronDown, ChevronUp } from 'lucide-react';
import { checkLocationSafety } from '../services/geminiService';
import { LocationStatus, Prefecture } from '../types';
import L from 'leaflet';

interface LocationCheckProps {
  onBack: () => void;
  selectedPrefecture: Prefecture;
}

const LocationCheck: React.FC<LocationCheckProps> = ({ onBack, selectedPrefecture }) => {
  const [coords, setCoords] = useState<GeolocationCoordinates | null>(null);
  const [status, setStatus] = useState<LocationStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // New state for minimization
  const [isMinimized, setIsMinimized] = useState(false);

  // Map References
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);

  // Function to perform safety check
  const performCheck = async (latitude: number, longitude: number) => {
    setLoading(true);
    setError(null);
    setIsMinimized(false); // Auto expand on new check
    try {
        const result = await checkLocationSafety(latitude, longitude, selectedPrefecture.name);
        setStatus(result);
    } catch (err) {
        setError("解析に失敗しました。");
    } finally {
        setLoading(false);
    }
  };

  const handleGPSCheck = () => {
    setLoading(true);
    setStatus(null);
    setError(null);
    setIsMinimized(false); // Ensure expanded when checking

    if (!navigator.geolocation) {
      setError("お使いの端末は位置情報をサポートしていません。");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords(position.coords);
        performCheck(position.coords.latitude, position.coords.longitude);
      },
      (err) => {
        console.error(err);
        setError("位置情報の取得が許可されていません。");
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
      attributionControl: false
    });

    // Default view to prefecture center
    map.setView([selectedPrefecture.lat, selectedPrefecture.lng], 10);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);
    
    // Zoom control
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    mapInstanceRef.current = map;

    // Prevent grey map issue by invalidating size after mount
    setTimeout(() => {
        map.invalidateSize();
    }, 200);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [selectedPrefecture]);

  // Update Map when coords change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (coords) {
        // Fly to user location
        map.flyTo([coords.latitude, coords.longitude], 16, { animate: true, duration: 1.5 });

        // Remove old marker
        if (userMarkerRef.current) userMarkerRef.current.remove();
        if (circleRef.current) circleRef.current.remove();

        // Add Pulsing Dot Icon
        const icon = L.divIcon({
            className: 'custom-pin',
            html: `
                <div class="relative flex items-center justify-center w-6 h-6">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-hunter-accent opacity-75"></span>
                    <span class="relative inline-flex rounded-full h-4 w-4 bg-hunter-accent border-2 border-white"></span>
                </div>
            `,
            iconSize: [24, 24],
            iconAnchor: [12, 12]
        });

        userMarkerRef.current = L.marker([coords.latitude, coords.longitude], { icon }).addTo(map);
        
        // Add Safety Circle (e.g., 200m radius check visual)
        circleRef.current = L.circle([coords.latitude, coords.longitude], {
            color: '#d97706',
            fillColor: '#d97706',
            fillOpacity: 0.1,
            radius: 200
        }).addTo(map);

    } else {
        // Reset to prefecture view
        map.flyTo([selectedPrefecture.lat, selectedPrefecture.lng], 10);
    }
  }, [coords, selectedPrefecture]);

  // Initial check based on GPS when component loads
  useEffect(() => {
    handleGPSCheck();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="h-full w-full relative bg-gray-50 flex flex-col font-sans">
      
      {/* 1. Interactive Leaflet Map Layer */}
      <div className="absolute inset-0 z-0 bg-gray-100">
         <div 
            ref={mapContainerRef} 
            className="w-full h-full"
            style={{ zIndex: 0 }}
         />
      </div>

      {/* 2. Top Header (Floating) */}
      <div className="relative z-10 p-4 pointer-events-none">
         <div className="flex items-center justify-between pointer-events-auto">
            <button 
                onClick={onBack} 
                className="p-3 rounded-full bg-white/90 text-gray-800 backdrop-blur-md border border-gray-200 shadow-md active:scale-95 transition-all hover:bg-white"
            >
                <ArrowLeft size={24} />
            </button>
            <div className="px-4 py-2 rounded-full bg-white/90 text-gray-800 backdrop-blur-md border border-gray-200 shadow-md font-bold text-sm flex items-center gap-2">
                <Target size={16} className="text-hunter-accent" />
                {coords ? '現在地周辺' : `${selectedPrefecture.name}エリア`}
            </div>
         </div>
      </div>

      {/* Spacer */}
      <div className="flex-1 pointer-events-none" />

      {/* 3. Bottom Sheet (Status & Controls) */}
      <div 
        className={`
            relative z-10 bg-white/95 backdrop-blur-xl rounded-t-3xl border-t border-gray-200 
            shadow-[0_-10px_40px_rgba(0,0,0,0.1)] transition-all duration-300 ease-in-out
            ${isMinimized ? 'translate-y-[calc(100%-80px)] pb-0' : 'translate-y-0 p-6 pb-8'}
        `}
      >
         {/* Drag Handle / Toggle Button */}
         <div 
            onClick={() => status && setIsMinimized(!isMinimized)}
            className="w-full h-10 flex items-center justify-center -mt-2 cursor-pointer touch-none"
         >
             {isMinimized ? (
                 <ChevronUp size={24} className="text-gray-400 animate-bounce" />
             ) : (
                 <div className="w-12 h-1.5 bg-gray-300 rounded-full opacity-50 mb-2" />
             )}
         </div>

         {/* Content Area */}
         <div className="flex flex-col">
             {loading ? (
                <div className="flex flex-col items-center justify-center space-y-3 py-4 min-h-[120px]">
                    <Loader2 className="w-8 h-8 text-hunter-accent animate-spin" />
                    <p className="text-sm text-gray-500 animate-pulse">
                        現在地の地形・規制を解析中...
                    </p>
                </div>
             ) : error ? (
                 <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex flex-col items-center text-center gap-2 min-h-[120px]">
                    <AlertTriangle className="text-red-500" size={24}/>
                    <p className="text-red-600 text-sm">{error}</p>
                    <button 
                        onClick={handleGPSCheck}
                        className="text-xs bg-red-100 px-4 py-2 rounded-lg text-red-600 mt-2 hover:bg-red-200 transition-colors"
                    >
                        再試行
                    </button>
                 </div>
             ) : status ? (
                <div className="animate-fade-in">
                    {/* Header Part (Always visible or visible in minimized state if we adjusted styling, but here it slides) */}
                    <div className="flex items-center gap-4 mb-4">
                         {status.isAllowed ? (
                            <div className="p-3 bg-emerald-100 rounded-full ring-1 ring-emerald-200 shadow-sm">
                                <CheckCircle className="w-8 h-8 text-emerald-600 flex-shrink-0" />
                            </div>
                        ) : (
                            <div className="p-3 bg-red-100 rounded-full ring-1 ring-red-200 shadow-sm">
                                <XCircle className="w-8 h-8 text-red-600 flex-shrink-0" />
                            </div>
                        )}
                        <div className="flex-1">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className={`text-xs font-bold tracking-wider uppercase mb-0.5 ${status.isAllowed ? 'text-emerald-600' : 'text-red-600'}`}>
                                        判定結果
                                    </p>
                                    <h2 className={`text-xl font-bold leading-tight ${status.isAllowed ? 'text-gray-900' : 'text-red-900'}`}>
                                        {status.message}
                                    </h2>
                                </div>
                                {isMinimized && (
                                    <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-500 whitespace-nowrap">
                                        詳細を表示
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                    
                    {/* Details (Hidden when minimized via CSS height/overflow or just container transform) */}
                    {/* Since we transform the container, this content is naturally hidden off-screen */}
                    
                    <div className="space-y-4">
                        <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                            <p className="text-sm text-gray-600 leading-relaxed">
                                {status.details}
                            </p>
                            {status.nearbyLandmark && (
                                <div className="mt-2 pt-2 border-t border-gray-200 flex items-center gap-1 text-xs text-blue-600">
                                    <ExternalLink size={10} />
                                    <span>{status.nearbyLandmark.name}</span>
                                </div>
                            )}
                        </div>

                        {/* Re-check Button */}
                        <button 
                            onClick={handleGPSCheck}
                            disabled={loading}
                            className={`w-full py-4 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all active:scale-95 ${
                                loading 
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                                : 'bg-hunter-accent text-white shadow-lg shadow-orange-200 hover:bg-orange-600'
                            }`}
                        >
                            <Navigation size={18} className={loading ? 'animate-spin' : ''} />
                            {loading ? '現在地を更新中...' : 'この場所を再確認'}
                        </button>
                    </div>
                </div>
             ) : null}
         </div>
      </div>
    </div>
  );
};

export default LocationCheck;