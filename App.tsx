import React, { useState } from 'react';
import SplashScreen from './components/SplashScreen';
import LicenseLogin from './components/LicenseLogin';
import Dashboard from './components/Dashboard';
import CameraCapture from './components/CameraCapture';
import LocationCheck from './components/LocationCheck';
import Feed from './components/Feed';
import PrefectureChat from './components/PrefectureChat';
import SightingChat from './components/SightingChat';
import { User, AppView, Post, Prefecture, ChatMessage } from './types';
import { PREFECTURES } from './data/prefectures';

// Mock initial data
const MOCK_POSTS: Post[] = [
  {
    id: '1',
    userId: 'user_001',
    userName: '田中 健',
    imageUrl: 'https://picsum.photos/400/300', 
    species: '鹿',
    description: '川沿いで大きな鹿を発見しました。警戒心が強いです。',
    timestamp: Date.now() - 3600000,
    prefecture: '東京都',
    location: { lat: 35.689, lng: 139.692 }
  },
  {
    id: '2',
    userId: 'user_002',
    userName: 'S. Yamamoto',
    imageUrl: 'https://picsum.photos/400/301',
    species: '熊',
    description: '足跡を発見。近くにいる可能性があります。注意してください。',
    timestamp: Date.now() - 7200000,
    prefecture: '北海道',
    location: { lat: 43.064, lng: 141.347 } 
  },
  {
    id: '3',
    userId: 'user_003',
    userName: 'K. Sato',
    imageUrl: 'https://picsum.photos/400/302',
    species: 'イノシシ',
    description: '山中でイノシシの群れを確認。',
    timestamp: Date.now() - 1200000,
    prefecture: '東京都',
    location: { lat: 35.72, lng: 139.55 }
  }
];

// Mock Chat Messages
const MOCK_MESSAGES: ChatMessage[] = [
  {
    id: 'c1',
    userId: 'user_001',
    userName: '田中 健',
    text: '奥多摩の方、雪はどうですか？',
    timestamp: Date.now() - 10000000,
    prefecture: '東京都'
  }
];

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<AppView>(AppView.SPLASH);
  const [activeSightingPost, setActiveSightingPost] = useState<Post | null>(null);
  
  const [selectedPrefecture, setSelectedPrefecture] = useState<Prefecture>(
    PREFECTURES.find(p => p.name === '東京都') || PREFECTURES[0]
  );

  const [posts, setPosts] = useState<Post[]>(MOCK_POSTS);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(MOCK_MESSAGES);

  const handleLogin = (authenticatedUser: User, loginPrefecture: Prefecture) => {
    setUser(authenticatedUser);
    setSelectedPrefecture(loginPrefecture);
    setCurrentView(AppView.DASHBOARD);
  };

  const handleNavigate = (view: AppView) => {
    setCurrentView(view);
  };

  const handleNewPost = (post: Post) => {
    const postWithPrefecture = { ...post, prefecture: selectedPrefecture.name };
    setPosts([postWithPrefecture, ...posts]);
    setCurrentView(AppView.FEED);
  };

  const handleCapturePost = (postId: string) => {
    setPosts(prev => prev.filter(p => p.id !== postId));
    alert("捕獲お疲れ様です！目撃情報を削除しました。");
  };

  const handleSendMessage = (text: string, postId?: string) => {
    if (!user) return;
    const newMessage: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      userId: user.id,
      userName: user.name,
      text: text,
      timestamp: Date.now(),
      prefecture: selectedPrefecture.name,
      postId: postId
    };
    setChatMessages([...chatMessages, newMessage]);
  };

  const handleOpenSightingChat = (post: Post) => {
    setActiveSightingPost(post);
    setCurrentView(AppView.SIGHTING_CHAT);
  };

  const handleUpdateUser = (updatedUser: User) => {
    setUser(updatedUser);
  };

  if (currentView === AppView.SPLASH) {
    return <SplashScreen onStart={() => setCurrentView(AppView.LOGIN)} />;
  }

  if (!user || currentView === AppView.LOGIN) {
    return <LicenseLogin onLogin={handleLogin} />;
  }

  switch (currentView) {
    case AppView.DASHBOARD:
      return (
        <Dashboard 
            user={user} 
            onNavigate={handleNavigate} 
            selectedPrefecture={selectedPrefecture}
            onSelectPrefecture={setSelectedPrefecture}
            onUpdateUser={handleUpdateUser}
        />
      );
    case AppView.CAMERA:
      return (
        <CameraCapture 
          user={user} 
          onPost={handleNewPost} 
          onBack={() => setCurrentView(AppView.DASHBOARD)} 
          prefecture={selectedPrefecture.name}
        />
      );
    case AppView.LOCATION:
      return (
        <LocationCheck 
            onBack={() => setCurrentView(AppView.DASHBOARD)} 
            selectedPrefecture={selectedPrefecture}
        />
      );
    case AppView.FEED:
      return (
        <Feed 
            user={user}
            posts={posts} 
            onBack={() => setCurrentView(AppView.DASHBOARD)} 
            selectedPrefecture={selectedPrefecture}
            onOpenSightingChat={handleOpenSightingChat}
            onCapture={handleCapturePost}
        />
      );
    case AppView.CHAT:
      return (
        <PrefectureChat 
           user={user}
           selectedPrefecture={selectedPrefecture}
           messages={chatMessages}
           onSendMessage={(txt) => handleSendMessage(txt)}
           onBack={() => setCurrentView(AppView.DASHBOARD)}
        />
      );
    case AppView.SIGHTING_CHAT:
      if (!activeSightingPost) return null;
      return (
        <SightingChat 
           user={user}
           post={activeSightingPost}
           messages={chatMessages}
           onSendMessage={(txt) => handleSendMessage(txt, activeSightingPost.id)}
           onBack={() => setCurrentView(AppView.FEED)}
        />
      );
    default:
      return (
        <Dashboard 
            user={user} 
            onNavigate={handleNavigate} 
            selectedPrefecture={selectedPrefecture}
            onSelectPrefecture={setSelectedPrefecture}
            onUpdateUser={handleUpdateUser}
        />
      );
  }
};

export default App;