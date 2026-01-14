
import React, { useState, useEffect } from 'react';
// Fix: Removed non-existent ShieldInfo and replaced with Shield
import { Camera, MapPin, Users, User as UserIcon, Siren, CheckCircle, XCircle, MessageSquare, Settings, Save, AlertTriangle, ToggleLeft, ToggleRight, X, CloudSun, Wind, Droplets, Sunrise, Sunset, Calendar, Clock, Shield } from 'lucide-react';
import { AppView, User, Prefecture } from '../types';
import { PREFECTURES } from '../data/prefectures';

interface DashboardProps {
  user: User;
  onNavigate: (view: AppView) => void;
  selectedPrefecture: Prefecture;
  onSelectPrefecture: (prefecture: Prefecture) => void;
  onUpdateUser: (user: User) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onNavigate, selectedPrefecture, onSelectPrefecture, onUpdateUser }) => {
  const [emergencyAlert, setEmergencyAlert] = useState<boolean>(false);
  const isHunter = user.role === 'hunter';
  const isGuest = user.role === 'guest';
  
  // Settings Modal State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editPrefecture, setEditPrefecture] = useState(selectedPrefecture.name);
  const [editNotifications, setEditNotifications] = useState(user.settings.notificationsEnabled);
  const [settingsMessage, setSettingsMessage] = useState<string | null>(null);

  // Time & Hunting Season Logic
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000); // Update every minute
    return () => clearInterval(timer);
  }, []);

  // Simulate incoming Emergency Alert (Mock Backend Push) - Only for Hunters
  useEffect(() => {
    if (!isHunter) return;
    
    const randomDelay = Math.floor(Math.random() * 50000) + 10000;
    const timeout = setTimeout(() => {
      const shouldTrigger = Math.random() < 0.3; // 30% chance
      if (shouldTrigger && user.settings.notificationsEnabled) {
        setEmergencyAlert(true);
      }
    }, randomDelay);

    return () => clearTimeout(timeout);
  }, [user.settings.notificationsEnabled, isHunter]);

  const currentMonth = currentTime.getMonth() + 1;
  const currentDay = currentTime.getDate();
  
  let isHuntingSeason = false;
  if (currentMonth === 11 && currentDay >= 15) isHuntingSeason = true;
  else if (currentMonth === 12 || currentMonth === 1) isHuntingSeason = true;
  else if (currentMonth === 2 && currentDay <= 15) isHuntingSeason = true;
  
  const sunriseTime = new Date(currentTime);
  sunriseTime.setHours(6, 45, 0);
  const sunsetTime = new Date(currentTime);
  sunsetTime.setHours(16, 30, 0);

  const isDaytime = currentTime >= sunriseTime && currentTime < sunsetTime;
  const timeUntilSunset = Math.floor((sunsetTime.getTime() - currentTime.getTime()) / (1000 * 60));
  
  const currentMonthStr = new Date().toISOString().slice(0, 7); // YYYY-MM
  const canChangeName = user.settings.lastNameChangeMonth !== currentMonthStr || user.settings.nameChangeCount < 2;
  const remainingNameChanges = (user.settings.lastNameChangeMonth !== currentMonthStr) ? 2 : (2 - user.settings.nameChangeCount);

  const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;
  const daysSincePrefChange = user.settings.lastPrefectureChangedAt 
    ? (Date.now() - user.settings.lastPrefectureChangedAt) / (1000 * 60 * 60 * 24) 
    : 999;
  
  // Guest can always change prefecture. Hunters have 30 days restriction.
  const canChangePrefecture = isGuest || !user.settings.lastPrefectureChangedAt || daysSincePrefChange >= 30;
  const nextPrefChangeDate = user.settings.lastPrefectureChangedAt 
    ? new Date(user.settings.lastPrefectureChangedAt + ONE_MONTH_MS).toLocaleDateString()
    : null;

  const handleSaveSettings = () => {
    let newNameCount = user.settings.nameChangeCount;
    let newNameMonth = user.settings.lastNameChangeMonth;
    let newPrefChangeAt = user.settings.lastPrefectureChangedAt;

    if (currentMonthStr !== user.settings.lastNameChangeMonth) {
        newNameMonth = currentMonthStr;
        newNameCount = 0;
    }

    if (editName !== user.name) {
        if (!canChangeName && isHunter) {
            setSettingsMessage("名前の変更回数上限（月2回）に達しています。");
            return;
        }
        newNameCount++;
    }

    if (editPrefecture !== selectedPrefecture.name) {
        if (!canChangePrefecture) {
            setSettingsMessage(`都道府県の変更は1ヶ月に1回までです。次回変更可能日: ${nextPrefChangeDate}`);
            return;
        }
        // Only update the timestamp for hunters to enforce the 30-day rule. 
        // Guests remain unrestricted so we don't strictly need to throttle the timestamp.
        newPrefChangeAt = Date.now();
        const newPref = PREFECTURES.find(p => p.name === editPrefecture);
        if (newPref) onSelectPrefecture(newPref);
    }

    const updatedUser: User = {
        ...user,
        name: editName,
        settings: {
            ...user.settings,
            notificationsEnabled: editNotifications,
            nameChangeCount: newNameCount,
            lastNameChangeMonth: newNameMonth,
            lastPrefectureChangedAt: newPrefChangeAt
        }
    };

    onUpdateUser(updatedUser);
    setIsSettingsOpen(false);
    setSettingsMessage(null);
  };

  const openSettings = () => {
    setEditName(user.name);
    setEditPrefecture(selectedPrefecture.name);
    setEditNotifications(user.settings.notificationsEnabled);
    setSettingsMessage(null);
    setIsSettingsOpen(true);
  };

  return (
    <div className="h-full bg-white text-gray-900 flex flex-col relative overflow-hidden">
      {/* Header */}
      <header className="px-6 py-4 flex justify-between items-center bg-white/90 backdrop-blur-sm sticky top-0 z-10 border-b border-gray-100 flex-shrink-0">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-gray-900 flex items-center gap-3">
            HunterConnect
            <span className={`px-3 py-1 text-white text-lg rounded-full font-bold shadow-md ${isHunter ? 'bg-hunter-accent' : 'bg-blue-600'}`}>
                {isHunter ? '狩猟者' : 'ゲスト'}
            </span>
          </h1>
          <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
            <UserIcon size={10} />
            {user.name} {isHunter ? '(認証済み)' : '(一般アクセス)'}
          </p>
        </div>
        <div className="flex items-center gap-2">
            <button
                onClick={openSettings}
                className={`p-2 rounded-full text-white transition-colors shadow-sm active:scale-95 flex items-center gap-2 ${isHunter ? 'bg-hunter-accent hover:bg-orange-600' : 'bg-blue-600 hover:bg-blue-700'}`}
                title="設定"
            >
                <Settings size={20} />
            </button>
        </div>
      </header>

      {/* Main Content Scrollable Area */}
      <main className="flex-1 overflow-y-auto overscroll-none p-6 pb-24">
        <div className="max-w-md mx-auto w-full flex flex-col gap-6">

            {/* Combined Info Widgets Row */}
            <div className="grid grid-cols-2 gap-4">
                {/* Weather Widget */}
                <div className="col-span-1 bg-gradient-to-br from-blue-500 to-blue-600 rounded-3xl p-4 text-white shadow-lg shadow-blue-200 relative overflow-hidden flex flex-col justify-between h-40">
                    <div className="absolute -right-4 -top-4 w-20 h-20 bg-white/20 rounded-full blur-xl"></div>
                    <div>
                        <p className="text-[10px] font-medium text-blue-100 mb-1 flex items-center gap-1">
                            <MapPin size={10} /> {selectedPrefecture.name}
                        </p>
                        <div className="flex items-end gap-1">
                            <span className="text-3xl font-bold tracking-tighter">12°</span>
                            <CloudSun size={24} className="mb-1 text-blue-100" />
                        </div>
                    </div>
                    <div className="flex gap-2 mt-2">
                        <div className="bg-white/10 rounded-lg p-2 flex-1 flex flex-col items-center justify-center">
                            <Wind size={14} className="mb-1 text-blue-100" />
                            <span className="text-[10px] font-bold">3m</span>
                        </div>
                        <div className="bg-white/10 rounded-lg p-2 flex-1 flex flex-col items-center justify-center">
                            <Droplets size={14} className="mb-1 text-blue-100" />
                            <span className="text-[10px] font-bold">30%</span>
                        </div>
                    </div>
                </div>

                {/* Hunting Time Widget */}
                <div className={`col-span-1 rounded-3xl p-4 text-white shadow-lg relative overflow-hidden flex flex-col justify-between h-40 ${isDaytime ? 'bg-gradient-to-br from-orange-500 to-red-600 shadow-orange-200' : 'bg-gradient-to-br from-indigo-900 to-slate-900 shadow-indigo-200'}`}>
                    <div className="absolute -right-4 -top-4 w-20 h-20 bg-white/10 rounded-full blur-xl"></div>
                    
                    <div>
                        <p className="text-[10px] font-medium text-white/80 mb-1 flex items-center gap-1">
                            <Clock size={10} /> 可猟時間 (目安)
                        </p>
                        {isDaytime ? (
                            <div>
                                <span className="text-xs text-orange-100">日没まで残り</span>
                                <div className="text-2xl font-bold tracking-tighter flex items-baseline gap-1">
                                    {Math.floor(timeUntilSunset / 60)}<span className="text-sm">時間</span>
                                    {timeUntilSunset % 60}<span className="text-sm">分</span>
                                </div>
                            </div>
                        ) : (
                            <div>
                                <span className="text-xs text-indigo-200">時間外・発砲禁止</span>
                                <div className="text-lg font-bold tracking-tighter mt-1">
                                    日の出待機
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-between items-end text-xs font-medium border-t border-white/20 pt-2 mt-1">
                        <div className="flex flex-col items-center">
                            <Sunrise size={14} className="mb-0.5 opacity-80" />
                            06:45
                        </div>
                        <div className="w-px h-6 bg-white/20"></div>
                        <div className="flex flex-col items-center">
                            <Sunset size={14} className="mb-0.5 opacity-80" />
                            16:30
                        </div>
                    </div>
                </div>
            </div>

            {/* Hunting Season Status Bar */}
            <div className={`w-full px-4 py-3 rounded-2xl flex items-center justify-between border ${isHuntingSeason ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-gray-100 border-gray-200 text-gray-500'}`}>
                <div className="flex items-center gap-2">
                    <Calendar size={18} />
                    <span className="text-sm font-bold">{selectedPrefecture.name} 猟期ステータス</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold px-2 py-1 rounded-md ${isHuntingSeason ? 'bg-emerald-200 text-emerald-800' : 'bg-gray-200 text-gray-600'}`}>
                        {isHuntingSeason ? "猟期中 (OPEN)" : "禁猟期 (CLOSED)"}
                    </span>
                </div>
            </div>
            
            {/* Main Action Grid (Changes based on Role) */}
            <div className={`grid gap-4 ${isHunter ? 'grid-cols-2' : 'grid-cols-1'}`}>
                
                {/* 1. 情報を確認 (Blue) - Always shown */}
                <button
                    onClick={() => onNavigate(AppView.FEED)}
                    className={`group relative overflow-hidden bg-gradient-to-br from-blue-50 to-white rounded-3xl p-5 flex flex-col justify-between items-start border border-blue-200 hover:border-blue-400 transition-all active:scale-95 shadow-lg shadow-blue-100/50 ${isHunter ? 'h-40' : 'h-32'}`}
                >
                    <div className="bg-blue-100 p-3 rounded-2xl text-blue-600 group-hover:bg-blue-500 group-hover:text-white transition-colors border border-blue-200">
                        <Users size={24} />
                    </div>
                    <div className="flex justify-between w-full items-end">
                        <div>
                            <h2 className="text-lg font-bold text-blue-800 leading-tight mb-1">情報を確認</h2>
                            <p className="text-blue-600 text-[10px]">目撃マップ</p>
                        </div>
                        {!isHunter && <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-bold">一般公開情報</span>}
                    </div>
                </button>

                {isHunter && (
                    <>
                        {/* 2. 写真を撮る (Yellow) - Hunter Only */}
                        <button
                            onClick={() => onNavigate(AppView.CAMERA)}
                            className="group relative overflow-hidden bg-gradient-to-br from-yellow-50 to-white rounded-3xl p-5 h-40 flex flex-col justify-between items-start border border-yellow-200 hover:border-yellow-400 transition-all shadow-lg shadow-yellow-100/50 active:scale-95"
                        >
                            <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-400/10 rounded-full blur-xl -mr-8 -mt-8 pointer-events-none"></div>
                            <div className="bg-yellow-100 p-3 rounded-2xl text-yellow-600 group-hover:bg-yellow-500 group-hover:text-white transition-colors border border-yellow-200">
                                <Camera size={24} />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-yellow-800 leading-tight mb-1">写真を撮る</h2>
                                <p className="text-yellow-600 text-[10px]">獲物を記録・AI解析</p>
                            </div>
                        </button>

                        {/* 3. 現在地 (Green) - Hunter Only */}
                        <button
                            onClick={() => onNavigate(AppView.LOCATION)}
                            className="group relative overflow-hidden bg-gradient-to-br from-green-50 to-white rounded-3xl p-5 h-40 flex flex-col justify-between items-start border border-green-200 hover:border-green-400 transition-all active:scale-95 shadow-lg shadow-green-100/50"
                        >
                            <div className="bg-green-100 p-3 rounded-2xl text-green-600 group-hover:bg-green-500 group-hover:text-white transition-colors border border-green-200">
                                <MapPin size={24} />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-green-800 leading-tight mb-1">現在地</h2>
                                <p className="text-green-600 text-[10px]">可猟エリア判定</p>
                            </div>
                        </button>

                        {/* 4. オープンチャット (Purple) - Hunter Only */}
                        <button
                            onClick={() => onNavigate(AppView.CHAT)}
                            className="group relative overflow-hidden bg-gradient-to-br from-purple-50 to-white rounded-3xl p-5 h-40 flex flex-col justify-between items-start border border-purple-200 hover:border-purple-400 transition-all active:scale-95 shadow-lg shadow-purple-100/50"
                        >
                            <div className="absolute top-0 right-0 flex gap-1 p-3">
                                <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_5px_#22c55e] animate-pulse"></div>
                            </div>
                            <div className="bg-purple-100 p-3 rounded-2xl text-purple-600 group-hover:bg-purple-500 group-hover:text-white transition-colors border border-purple-200">
                                <MessageSquare size={24} />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-purple-800 leading-tight mb-1">オープン<br/>チャット</h2>
                                <p className="text-purple-600 text-[10px]">{selectedPrefecture.name}の仲間</p>
                            </div>
                        </button>
                    </>
                )}
            </div>

            {/* Role Notice */}
            {!isHunter && (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 flex gap-3 items-start">
                    {/* Fix: Replaced ShieldInfo with Shield */}
                    <Shield size={20} className="text-blue-500 flex-shrink-0 mt-0.5" />
                    <div className="text-xs text-blue-700 leading-relaxed">
                        <span className="font-bold text-blue-600 block mb-1">ゲストモード</span>
                        現在は一般公開されている目撃情報とエリアの気象状況のみ閲覧可能です。狩猟活動の記録や、限定チャットへの参加には狩猟免状による本人確認が必要です。
                    </div>
                </div>
            )}

            {isHunter && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-100 flex gap-3 items-start mt-2">
                    <div className="mt-1 text-red-500 font-bold text-lg">!</div>
                    <div className="text-xs text-red-700 leading-relaxed">
                        <span className="font-bold text-red-600 block mb-1">安全第一</span>
                        発砲の際は周囲の安全を十分に確認してください。電波の届かないエリアではオフラインマップ（近日公開）をご利用ください。
                    </div>
                </div>
            )}
        </div>
      </main>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-gray-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-sm rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 relative animate-slide-up">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <Settings size={24} className="text-gray-400" />
                        設定
                    </h2>
                    <button onClick={() => setIsSettingsOpen(false)} className="p-2 bg-gray-100 rounded-full text-gray-500">
                        <X size={20} />
                    </button>
                </div>

                {settingsMessage && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-600">
                        <AlertTriangle size={14} className="flex-shrink-0 mt-0.5" />
                        {settingsMessage}
                    </div>
                )}

                <div className="space-y-6">
                    {/* Prefecture Settings */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase flex justify-between">
                            活動エリア（都道府県）
                            <span className={canChangePrefecture ? "text-green-600" : "text-red-500"}>
                                {isGuest ? "いつでも変更可能" : (canChangePrefecture ? "変更可能" : `次回: ${nextPrefChangeDate}`)}
                            </span>
                        </label>
                        <select 
                            value={editPrefecture}
                            onChange={(e) => setEditPrefecture(e.target.value)}
                            disabled={!canChangePrefecture}
                            className={`w-full p-3 rounded-xl border ${!canChangePrefecture ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed' : 'bg-white text-gray-900 border-gray-300 focus:border-hunter-accent'}`}
                        >
                            {PREFECTURES.map((pref) => (
                                <option key={pref.name} value={pref.name}>{pref.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Name Settings */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase flex justify-between">
                            表示名
                            {isHunter && <span className={remainingNameChanges > 0 ? "text-green-600" : "text-red-500"}>
                                残り変更回数: {remainingNameChanges}回
                            </span>}
                        </label>
                        <input 
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            disabled={!isHunter || (remainingNameChanges <= 0 && editName === user.name)}
                            className={`w-full p-3 rounded-xl border ${(!isHunter || remainingNameChanges <= 0) ? 'bg-gray-100 text-gray-400 border-gray-200' : 'bg-white text-gray-900 border-gray-300 focus:border-hunter-accent'}`}
                        />
                        {!isHunter && <p className="text-[10px] text-gray-400 italic">※ ゲストの名前は変更できません。</p>}
                    </div>

                    {/* Notification Settings */}
                    <div className="flex items-center justify-between py-2 border-t border-gray-100">
                        <label className="text-sm font-bold text-gray-700">通知</label>
                        <button 
                            onClick={() => setEditNotifications(!editNotifications)}
                            disabled={!isHunter}
                            className={`${isHunter ? 'text-hunter-accent' : 'text-gray-300 opacity-50'} transition-colors`}
                        >
                            {editNotifications ? <ToggleRight size={40} /> : <ToggleLeft size={40} className="text-gray-300" />}
                        </button>
                    </div>

                    <button 
                        onClick={handleSaveSettings}
                        className={`w-full text-white font-bold py-3 rounded-xl shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all ${isHunter ? 'bg-hunter-accent shadow-orange-200' : 'bg-blue-600 shadow-blue-200'}`}
                    >
                        <Save size={18} />
                        保存する
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Emergency Alert Modal (Hunter Only) */}
      {isHunter && emergencyAlert && (
         <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-gray-900/80 backdrop-blur-md animate-in fade-in zoom-in duration-300">
            <div className="bg-white w-full max-w-sm rounded-3xl border-2 border-red-600 shadow-2xl p-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-5">
                    <Siren size={120} className="text-red-600" />
                </div>
                
                <div className="flex items-center gap-3 mb-4">
                    <div className="bg-red-50 p-3 rounded-full animate-pulse border border-red-100">
                        <Siren size={32} className="text-red-500" />
                    </div>
                    <div>
                        <p className="text-red-500 font-bold text-xs tracking-widest uppercase">Emergency Alert</p>
                        <h2 className="text-xl font-bold text-gray-900">緊急出動要請</h2>
                    </div>
                </div>
                
                <div className="bg-red-50 rounded-xl p-4 border border-red-100 mb-6">
                    <h3 className="font-bold text-red-800 mb-1">{selectedPrefecture.name}猟友会より</h3>
                    <p className="text-sm text-gray-600 leading-relaxed">
                        {selectedPrefecture.name}山間部にて大型獣の目撃情報が多数寄せられています。近隣のハンターは可能な限り出動をお願いします。
                    </p>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                    <button 
                        onClick={() => {
                            setEmergencyAlert(false);
                        }}
                        className="bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold py-3 rounded-xl flex flex-col items-center justify-center gap-1 border border-gray-200 transition-all active:scale-95"
                    >
                        <XCircle size={20} />
                        <span className="text-xs">行けない</span>
                    </button>
                    <button 
                        onClick={() => {
                            setEmergencyAlert(false);
                            alert("ご協力ありがとうございます。\n詳細な位置情報を送信しました。");
                        }}
                        className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl flex flex-col items-center justify-center gap-1 shadow-lg shadow-red-200 transition-all active:scale-95"
                    >
                        <CheckCircle size={20} />
                        <span className="text-xs">いける（出動）</span>
                    </button>
                </div>
            </div>
         </div>
       )}
    </div>
  );
};

export default Dashboard;
