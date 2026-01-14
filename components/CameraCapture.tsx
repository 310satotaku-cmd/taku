import React, { useState, useRef } from 'react';
import { Camera, X, Check, Loader2, AlertTriangle, Info } from 'lucide-react';
import { AppView, Post, User } from '../types';
import { fileToGenerativePart, identifyAnimal } from '../services/geminiService';

interface CameraCaptureProps {
  user: User;
  onPost: (post: Post) => void;
  onBack: () => void;
  prefecture: string;
}

const CameraCapture: React.FC<CameraCaptureProps> = ({ user, onPost, onBack, prefecture }) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<{ species: string; warning?: string } | null>(null);
  const [description, setDescription] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAnalyzing(true);
    setAnalysis(null);

    try {
      // Create preview
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);

      // Analyze with Gemini
      const base64 = await fileToGenerativePart(file);
      const result = await identifyAnimal(base64);
      
      setAnalysis({
        species: result.species,
        warning: result.warning
      });
      
      // Pre-fill description
      setDescription(`${result.species}を発見しました。`);

    } catch (error) {
      console.error(error);
      setAnalysis({ species: "不明", warning: "解析できませんでした" });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = () => {
    if (!imagePreview || !analysis) return;

    // Simulate getting location
    navigator.geolocation.getCurrentPosition((position) => {
        const newPost: Post = {
          id: Math.random().toString(36).substr(2, 9),
          userId: user.id,
          userName: user.name,
          imageUrl: imagePreview,
          species: analysis.species,
          description: description,
          timestamp: Date.now(),
          prefecture: prefecture,
          location: {
              lat: position.coords.latitude,
              lng: position.coords.longitude
          }
        };
        onPost(newPost);
    }, (err) => {
        // Fallback without location
         const newPost: Post = {
          id: Math.random().toString(36).substr(2, 9),
          userId: user.id,
          userName: user.name,
          imageUrl: imagePreview,
          species: analysis.species,
          description: description,
          timestamp: Date.now(),
          prefecture: prefecture,
        };
        onPost(newPost);
    });
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <div className="flex-1 relative flex flex-col">
        {!imagePreview ? (
          // Camera View (Simulated with file input for PWA compatibility)
          <div className="flex-1 flex flex-col items-center justify-center p-6 space-y-6 bg-gray-50">
            <h2 className="text-2xl font-bold text-gray-900">獲物を記録</h2>
            <div className="w-full max-w-md aspect-[3/4] bg-white rounded-3xl border-2 border-gray-200 flex items-center justify-center relative overflow-hidden shadow-lg">
                <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                    <div className="border-r border-b border-gray-100"></div>
                    <div className="border-r border-b border-gray-100"></div>
                    <div className="border-b border-gray-100"></div>
                    <div className="border-r border-b border-gray-100"></div>
                    <div className="border-r border-b border-gray-100"></div>
                    <div className="border-b border-gray-100"></div>
                    <div className="border-r border-gray-100"></div>
                    <div className="border-r border-gray-100"></div>
                    <div className=""></div>
                </div>
                <Camera size={64} className="text-gray-300" />
            </div>
            
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleCapture}
                className="hidden"
            />
            
            <div className="flex w-full max-w-md justify-between px-8 items-center">
                 <button onClick={onBack} className="p-4 rounded-full bg-white text-gray-600 shadow-md border border-gray-200">
                    <X size={24} />
                 </button>
                 <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-20 h-20 rounded-full border-4 border-hunter-accent flex items-center justify-center bg-white shadow-xl active:scale-95 transition-all"
                 >
                    <div className="w-16 h-16 bg-hunter-accent rounded-full"></div>
                 </button>
                 <div className="w-14"></div> {/* Spacer */}
            </div>
          </div>
        ) : (
          // Preview & Analysis View
          <div className="flex-1 flex flex-col bg-gray-50">
            <div className="relative h-1/2 bg-black">
                <img src={imagePreview} alt="Preview" className="w-full h-full object-contain" />
                <button 
                    onClick={() => setImagePreview(null)}
                    className="absolute top-4 left-4 p-2 bg-black/50 rounded-full text-white backdrop-blur-sm"
                >
                    <X size={20} />
                </button>
            </div>
            
            <div className="flex-1 p-6 space-y-4 rounded-t-3xl bg-white -mt-6 relative z-10 shadow-[0_-5px_20px_rgba(0,0,0,0.1)]">
                {analyzing ? (
                    <div className="flex flex-col items-center justify-center h-40 space-y-3">
                         <Loader2 className="animate-spin text-hunter-accent w-8 h-8" />
                         <p className="text-gray-500 animate-pulse">AIが獲物を解析中...</p>
                    </div>
                ) : (
                    <>
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-xs text-hunter-accent uppercase font-bold tracking-wider">AI Analysis</p>
                                <h2 className="text-2xl font-bold text-gray-900">{analysis?.species}</h2>
                            </div>
                            {analysis?.warning && (
                                <div className="bg-red-50 text-red-600 px-3 py-1 rounded-full text-xs flex items-center gap-1 border border-red-100">
                                    <AlertTriangle size={12} />
                                    <span>要注意</span>
                                </div>
                            )}
                        </div>
                        
                        {analysis?.warning && (
                            <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg flex gap-2 border border-gray-100">
                                <Info size={16} className="flex-shrink-0 mt-0.5" />
                                {analysis.warning}
                            </p>
                        )}

                        <div className="space-y-2 pt-2">
                            <label className="text-xs font-semibold text-gray-500">コメント・メモ</label>
                            <textarea 
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-gray-900 focus:outline-none focus:border-hunter-accent h-24 resize-none"
                                placeholder="特徴や状況を入力..."
                            />
                        </div>

                        <button 
                            onClick={handleSubmit}
                            className="w-full bg-hunter-accent text-white font-bold py-4 rounded-xl mt-4 flex items-center justify-center gap-2 hover:bg-orange-600 transition-colors shadow-lg shadow-orange-200"
                        >
                            <Check size={20} />
                            共有する
                        </button>
                    </>
                )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CameraCapture;