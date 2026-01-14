import React, { useEffect, useRef, useState, useMemo } from 'react';
import { ArrowLeft, Clock, MapPin, X, Navigation, AlertTriangle, Info, MessageSquare, CheckCircle } from 'lucide-react';
import { Post, Prefecture, User } from '../types';
import L from 'leaflet';

interface FeedProps {
  user: User; // Pass user to check role
  posts: Post[];
  onBack: () => void;
  selectedPrefecture: Prefecture;
  onOpenSightingChat: (post: Post) => void;
  onCapture: (postId: string) => void;
}

const Feed: React.FC<FeedProps> = ({ user, posts, onBack, selectedPrefecture, onOpenSightingChat, onCapture }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const isHunter = user.role === 'hunter';

  // Filter posts for the selected prefecture that have location data
  const filteredPosts = useMemo(() => {
    return posts.filter(
      post => post.prefecture === selectedPrefecture.name && post.location
    );
  }, [posts, selectedPrefecture]);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    try {
      const map = L.map(mapContainerRef.current, {
        zoomControl: false,
        attributionControl: false
      });

      map.setView([selectedPrefecture.lat, selectedPrefecture.lng], 9);

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      mapInstanceRef.current = map;

      setTimeout(() => {
        map.invalidateSize();
      }, 100);

    } catch (err) {
      console.error("Map initialization failed:", err);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Map View and Markers when inputs change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    map.flyTo([selectedPrefecture.lat, selectedPrefecture.lng], 9, {
        animate: true,
        duration: 1.5
    });

    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    filteredPosts.forEach(post => {
      if (!post.location) return;

      const icon = L.divIcon({
        className: 'custom-pin',
        html: `
          <div style="
            position: relative;
            width: 40px; 
            height: 40px; 
            background-color: ${isHunter ? '#d97706' : '#2563eb'}; 
            border-radius: 50% 50% 0 50%; 
            border: 3px solid white; 
            transform: rotate(45deg); 
            display: flex; 
            align-items: center; 
            justify-content: center; 
            box-shadow: 0 4px 6px rgba(0,0,0,0.3);
            cursor: pointer;
          ">
            <div style="
              width: 28px; 
              height: 28px; 
              border-radius: 50%; 
              overflow: hidden; 
              transform: rotate(-45deg);
              background-color: #f5f5f5;
            ">
                <img src="${post.imageUrl}" style="width: 100%; height: 100%; object-fit: cover;" />
            </div>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 40],
        popupAnchor: [0, -40]
      });

      const marker = L.marker([post.location.lat, post.location.lng], { icon }).addTo(map);

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        setSelectedPost(post);
        const targetLat = post.location!.lat - 0.006; 
        map.flyTo([targetLat, post.location!.lng], 14);
      });

      markersRef.current.push(marker);
    });
  }, [selectedPrefecture, filteredPosts, isHunter]);

  return (
    <div className="fixed inset-0 z-50 bg-gray-100 flex flex-col">
      <div className="absolute top-0 left-0 right-0 z-[1000] p-4 pointer-events-none">
        <div className="flex items-center justify-between pointer-events-auto">
          <button 
            onClick={onBack} 
            className="w-12 h-12 rounded-full bg-white/90 text-gray-800 flex items-center justify-center backdrop-blur-md shadow-md border border-gray-200 active:scale-95 transition-transform"
          >
            <ArrowLeft size={24} />
          </button>
          
          <div className="px-4 py-2 rounded-full bg-white/90 text-gray-800 backdrop-blur-md shadow-md border border-gray-200 font-bold text-sm flex items-center gap-2">
            <MapPin size={14} className={isHunter ? 'text-hunter-accent' : 'text-blue-600'} />
            {selectedPrefecture.name}
          </div>
        </div>
      </div>

      <div 
        ref={mapContainerRef} 
        className="w-full h-full bg-gray-100" 
        style={{ touchAction: 'none' }} 
      />

      {!selectedPost && filteredPosts.length > 0 && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-[900] pointer-events-none">
             <p className="bg-white/80 backdrop-blur text-gray-800 text-xs px-4 py-2 rounded-full border border-gray-200 shadow-lg animate-fade-in font-medium">
                ピンをタップして詳細を表示
             </p>
        </div>
      )}

      {filteredPosts.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center z-[800] pointer-events-none p-6">
             <div className="bg-white/90 backdrop-blur-md border border-gray-200 p-8 rounded-3xl text-center shadow-xl max-w-xs animate-fade-in">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-200">
                    <Info size={32} className="text-gray-400" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">情報はありません</h3>
                <p className="text-sm text-gray-500">
                    {selectedPrefecture.name}での目撃情報は<br/>まだ投稿されていません。
                </p>
             </div>
        </div>
      )}

      {selectedPost && (
        <div className="absolute bottom-0 left-0 right-0 z-[1000] p-4 animate-slide-up">
          <div className="bg-white/95 backdrop-blur-md rounded-3xl p-5 shadow-2xl border border-gray-200 text-gray-900 max-w-md mx-auto relative ring-1 ring-black/5">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setSelectedPost(null);
              }}
              className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full text-gray-500 hover:text-gray-900 hover:bg-gray-200 transition-colors"
            >
              <X size={20} />
            </button>

            <div className="flex gap-4">
              <div className="w-24 h-24 flex-shrink-0 rounded-xl overflow-hidden bg-gray-100 border border-gray-200 shadow-sm">
                <img src={selectedPost.imageUrl} alt={selectedPost.species} className="w-full h-full object-cover" />
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`${isHunter ? 'bg-hunter-accent' : 'bg-blue-600'} px-2 py-0.5 rounded text-[10px] font-bold text-white uppercase tracking-wider shadow-sm`}>
                    {selectedPost.species}
                  </span>
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <Clock size={10} />
                    {new Date(selectedPost.timestamp).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                
                <p className="text-sm font-bold text-gray-900 mb-2 leading-snug line-clamp-2">{selectedPost.description}</p>
                
                <div className="flex items-center gap-2 text-[10px] text-gray-400">
                  <div className="w-4 h-4 rounded-full bg-gray-200 flex items-center justify-center text-[8px] font-bold text-gray-700 border border-gray-300">
                     {selectedPost.userName.charAt(0)}
                  </div>
                  <span className="truncate">報告: {selectedPost.userName}</span>
                </div>
              </div>
            </div>
            
            {/* Action buttons - only visible to hunters */}
            {isHunter && (
              <div className="mt-5 grid grid-cols-2 gap-3">
                 <button 
                    onClick={() => onOpenSightingChat(selectedPost)}
                    className="flex items-center justify-center gap-2 py-3 bg-purple-50 text-purple-700 rounded-xl font-bold text-sm border border-purple-100 hover:bg-purple-100 transition-colors active:scale-95"
                 >
                   <MessageSquare size={16} />
                   チャット
                 </button>
                 <button 
                    onClick={() => {
                      onCapture(selectedPost.id);
                      setSelectedPost(null);
                    }}
                    className="flex items-center justify-center gap-2 py-3 bg-emerald-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-emerald-100 hover:bg-emerald-700 transition-colors active:scale-95"
                 >
                   <CheckCircle size={16} />
                   捕獲完了
                 </button>
              </div>
            )}
            
            {!isHunter && (
              <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-xl">
                 <p className="text-[10px] text-blue-600 font-medium text-center">
                   ※ 詳細なやり取りは認証済みユーザーのみ閲覧可能です。
                 </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Feed;