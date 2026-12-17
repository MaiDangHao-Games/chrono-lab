import { useEffect } from 'react';
import { useAppStore } from './store/useAppStore';
import { audioManager } from './engine/audioManager';
import { spriteManager } from './engine/spriteManager';
import { TopNavBar } from './components/TopNavBar';
import { RotatePrompt } from './components/RotatePrompt';
import { AuthScreen } from './components/AuthScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { ZoneSelectScreen } from './components/ZoneSelectScreen';
import { GameArenaScreen } from './components/GameArenaScreen';
import { PhysicsLabScreen } from './components/PhysicsLabScreen';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { AdminCmsScreen } from './components/AdminCmsScreen';
import { SettingsScreen } from './components/SettingsScreen';

export default function App() {
  const screen = useAppStore((s) => s.screen);
  const settings = useAppStore((s) => s.settings);
  const syncCloudData = useAppStore((s) => s.syncCloudData);

  useEffect(() => {
    spriteManager.preloadAll();
    void syncCloudData();
  }, [syncCloudData]);

  useEffect(() => {
    return audioManager.initAutoUnlock();
  }, []);

  useEffect(() => {
    audioManager.configure({
      muted: settings.muted,
      bgmVolume: settings.bgmVolume,
      sfxVolume: settings.sfxVolume,
    });
  }, [settings.muted, settings.bgmVolume, settings.sfxVolume]);

  useEffect(() => {
    audioManager.setScene(screen === 'arena' || screen === 'lab' ? 'arena' : 'lobby');
  }, [screen]);

  useEffect(() => {
    const onVisibility = () => audioManager.setSuspended(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const inGameplay = screen === 'arena' || screen === 'lab';
  const useKeyArtBackdrop = screen === 'auth' || screen === 'lobby';

  return (
    <div
      className={`app-shell ${inGameplay ? 'in-gameplay' : ''} ${
        useKeyArtBackdrop ? 'keyart-backdrop' : ''
      }`}
    >
      <RotatePrompt />
      <TopNavBar />
      <main className="main-content">
        {screen === 'auth' && <AuthScreen />}
        {screen === 'lobby' && <LobbyScreen />}
        {screen === 'zones' && <ZoneSelectScreen />}
        {screen === 'arena' && <GameArenaScreen />}
        {screen === 'lab' && <PhysicsLabScreen />}
        {screen === 'leaderboard' && <LeaderboardScreen />}
        {screen === 'profile' && <ProfileScreen />}
        {screen === 'admin' && <AdminCmsScreen />}
        {screen === 'settings' && <SettingsScreen />}
      </main>
    </div>
  );
}
