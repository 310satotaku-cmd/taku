import React, { useState, useRef } from 'react';
import { Camera, Loader2, Upload, ShieldCheck, AlertCircle, MapPin, User as UserIcon } from 'lucide-react';
import { fileToGenerativePart, verifyLicenseImage } from '../services/geminiService';
import { User, Prefecture } from '../types';
import { PREFECTURES } from '../data/prefectures';

interface LicenseLoginProps {
  onLogin: (user: User, prefecture: Prefecture) => void;
}

const LicenseLogin: React.FC<LicenseLoginProps> = ({ onLogin }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPrefectureName, setSelectedPrefectureName] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleHunterLogin = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!selectedPrefectureName) {
        setError("先に活動エリア（都道府県）を選択してください。");
        return;
    }

    setLoading(true);
    setError(null);

    try {
      const base64 = await fileToGenerativePart(file);
      const result = await verifyLicenseImage(base64);

      if (result.valid) {
        const selectedPref = PREFECTURES.find(p => p.name === selectedPrefectureName);
        if (!selectedPref) {
            throw new Error("Invalid prefecture selected");
        }

        const newUser: User = {
          id: Math.random().toString(36).substr(2, 9),
          name: result.name || "ハンター",
          role: 'hunter',
          licenseNumber: result.number || "Unknown",
          verifiedAt: new Date(),
          settings: {
            notificationsEnabled: true,
            lastPrefectureChangedAt: Date.now(),
            nameChangeCount: 0,
            lastNameChangeMonth: new Date().toISOString().slice(0, 7)
          }
        };
        onLogin(newUser, selectedPref);
      } else {
        setError("有効な狩猟免状として認識できませんでした。鮮明な写真を再度撮影してください。");
      }
    } catch (err) {
      console.error(err);
      setError("画像の処理中にエラーが発生しました。");
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = () => {
    const selectedPref = PREFECTURES.find(p => p.name === selectedPrefectureName) || PREFECTURES[12]; // Default Tokyo if not selected

    const guestUser: User = {
      id: 'guest_' + Math.random().toString(36).substr(2, 5),
      name: "閲覧ユーザー",
      role: 'guest',
      licenseNumber: "GUEST-ACCESS",
      verifiedAt: new Date(),
      settings: {
        notificationsEnabled: false,
        lastPrefectureChangedAt: Date.now(),
        nameChangeCount: 0,
        lastNameChangeMonth: new Date().toISOString().slice(0, 7)
      }
    };
    onLogin(guestUser, selectedPref);
  };

  const isReadyToScan = !!selectedPrefectureName;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-12 text-center space-y-8 bg-gradient-to-b from-orange-50 to-white overflow-y-auto">
      <div className="space-y-4 animate-fade-in mt-auto">
        <div className="mx-auto w-24 h-24 bg-white rounded-full flex items-center justify-center border-4 border-hunter-accent shadow-xl shadow-orange-100">
          <ShieldCheck size={48} className="text-hunter-accent" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 tracking-wider">HunterConnect</h1>
        <p className="text-gray-500 max-w-xs mx-auto">
          安全な狩猟のためのコミュニティ。<br />
          ログインしてエリア情報を確認します。
        </p>
      </div>

      <div className="w-full max-w-sm space-y-6">
        
        {/* Prefecture Selection */}
        <div className="space-y-2 text-left">
            <label className="text-xs font-bold text-gray-500 pl-1 uppercase tracking-wider flex items-center gap-1">
                <MapPin size={12} />
                主な活動エリア（都道府県）
            </label>
            <div className="relative">
                <select
                    value={selectedPrefectureName}
                    onChange={(e) => setSelectedPrefectureName(e.target.value)}
                    disabled={loading}
                    className="w-full bg-white text-gray-900 border border-gray-200 rounded-xl p-4 appearance-none focus:outline-none focus:border-hunter-accent focus:ring-1 focus:ring-hunter-accent transition-all font-bold shadow-sm"
                >
                    <option value="" disabled>選択してください</option>
                    {PREFECTURES.map((p) => (
                        <option key={p.name} value={p.name}>{p.name}</option>
                    ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none text-gray-500">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20"><path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" fillRule="evenodd"></path></svg>
                </div>
            </div>
        </div>

        {/* Hunter Login (Scan) */}
        <div className="space-y-3">
            <label className="text-xs font-bold text-gray-500 pl-1 uppercase tracking-wider flex items-center gap-1">
                <Camera size={12} />
                狩猟者ログイン
            </label>
            <div className="relative group">
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleHunterLogin}
                ref={fileInputRef}
                className="hidden"
                id="license-upload"
                disabled={loading || !isReadyToScan}
              />
              <label
                htmlFor="license-upload"
                className={`
                  flex flex-col items-center justify-center w-full h-40 
                  border-2 border-dashed rounded-2xl transition-all duration-300
                  ${!isReadyToScan 
                    ? 'border-gray-300 bg-gray-50 cursor-not-allowed opacity-50' 
                    : loading 
                        ? 'border-gray-400 bg-gray-100 cursor-wait' 
                        : 'border-hunter-accent/30 bg-orange-50/50 hover:bg-orange-50 hover:border-hunter-accent cursor-pointer'
                  }
                `}
              >
                {loading ? (
                  <div className="flex flex-col items-center space-y-3">
                    <Loader2 className="w-10 h-10 text-hunter-accent animate-spin" />
                    <span className="text-sm text-gray-500">免状を確認中...</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center space-y-2 text-gray-400 group-hover:text-hunter-accent transition-colors">
                    <Camera className={`w-10 h-10 ${!isReadyToScan ? 'text-gray-400' : 'text-hunter-accent'}`} />
                    <span className={`font-semibold text-base ${!isReadyToScan ? 'text-gray-400' : 'text-gray-700'}`}>
                        免状を撮影してログイン
                    </span>
                  </div>
                )}
              </label>
            </div>
        </div>

        {/* Guest Login */}
        <div className="relative">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-gray-200"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-gradient-to-b from-orange-50 to-white px-2 text-gray-400 font-bold">OR</span>
            </div>
        </div>

        <button
            onClick={handleGuestLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 py-4 px-4 rounded-2xl bg-white border-2 border-gray-200 text-gray-600 font-bold hover:bg-gray-50 transition-colors active:scale-95 disabled:opacity-50"
        >
            <UserIcon size={20} className="flex-shrink-0" />
            <span className="text-sm">出没状況を確認だけの方はこちら</span>
        </button>

        {error && (
          <div className="flex items-start gap-2 bg-red-50 border border-red-200 p-4 rounded-lg text-red-600 text-sm text-left animate-pulse">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400 mt-auto">
        ※ 狩猟者以外の一般の方は上記ボタンをご利用ください。
      </p>
    </div>
  );
};

export default LicenseLogin;