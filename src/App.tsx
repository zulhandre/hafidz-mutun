import { useState } from 'react';
import { useHafidzStore } from './hooks/useHafidzStore';
import { useCloudSync } from './hooks/useCloudSync';
import { READY_KITAB_LIST, findMaqtha } from './data';
import type { AppTab, KitabId } from './types/mutun';
import { HomeView } from './components/HomeView';
import { ReaderView } from './components/ReaderView';
import { MurajaahView } from './components/MurajaahView';
import { BottomNav } from './components/BottomNav';
import { SettingsSheet } from './components/SettingsSheet';
import { KitabListSheet } from './components/KitabListSheet';
import { AccountSheet } from './components/AccountSheet';

export function App() {
  const {
    store,
    stats,
    lastMutation,
    getMaqthaProgress,
    setStatus,
    rateAnki,
    scheduleAnkiCustom,
    resetAnkiSchedule,
    incrementTikrar,
    resetTikrar,
    setHasyiyah,
    setLastOpened,
    updateSettings,
    replaceStoreFromSync,
  } = useHafidzStore();

  const cloud = useCloudSync(store, lastMutation, replaceStoreFromSync);

  const [activeTab, setActiveTab] = useState<AppTab>('beranda');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [kitabSheetOpen, setKitabSheetOpen] = useState(false);
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);

  const activeEntry =
    findMaqtha(store.lastOpened.kitabId, store.lastOpened.maqthaId) ?? {
      kitab: READY_KITAB_LIST[0],
      maqtha: READY_KITAB_LIST[0].maqtha[0],
      index: 0,
    };

  const openMaqtha = (kitabId: KitabId, maqthaId?: string) => {
    const kitab =
      READY_KITAB_LIST.find((k) => k.id === kitabId) ?? READY_KITAB_LIST[0];
    const targetId =
      maqthaId && kitab.maqtha.some((m) => m.id === maqthaId)
        ? maqthaId
        : kitab.maqtha[0].id;
    setLastOpened(kitab.id, targetId);
    setActiveTab('hafal');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handlePrevMaqtha = () => {
    if (activeEntry.index > 0) {
      const prev = activeEntry.kitab.maqtha[activeEntry.index - 1];
      setLastOpened(activeEntry.kitab.id, prev.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNextMaqtha = () => {
    if (activeEntry.index < activeEntry.kitab.maqtha.length - 1) {
      const next = activeEntry.kitab.maqtha[activeEntry.index + 1];
      setLastOpened(activeEntry.kitab.id, next.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const otherDueItems = stats.dueList.filter((d) => d.maqthaId !== activeEntry.maqtha.id);
  const nextDueItem = otherDueItems[0] ?? null;

  return (
    <div className="min-h-[100dvh] w-full flex justify-center">
      <div className="app-shell relative w-full max-w-[440px] sm:shadow-[0_0_50px_rgba(24,25,31,0.08)]">
        {activeTab === 'beranda' && (
          <HomeView
            stats={stats}
            lastOpened={store.lastOpened}
            darkMode={store.settings.darkMode}
            isSignedIn={Boolean(cloud.user)}
            syncState={cloud.syncState}
            onToggleDarkMode={() =>
              updateSettings({ darkMode: !store.settings.darkMode })
            }
            onOpenKitab={openMaqtha}
            onOpenMurajaah={() => setActiveTab('murajaah')}
            onOpenKitabList={() => setKitabSheetOpen(true)}
            onOpenAccount={() => setAccountSheetOpen(true)}
          />
        )}

        {activeTab === 'hafal' && (
          <ReaderView
            kitab={activeEntry.kitab}
            maqtha={activeEntry.maqtha}
            maqthaIndex={activeEntry.index}
            progress={getMaqthaProgress(activeEntry.maqtha.id)}
            settings={store.settings}
            focusMode={focusMode}
            onExitFocusMode={() => setFocusMode(false)}
            nextDueItem={nextDueItem}
            remainingDueCount={otherDueItems.length}
            onBackHome={() => {
              setFocusMode(false);
              setActiveTab('beranda');
            }}
            onOpenKitabSheet={() => setKitabSheetOpen(true)}
            onOpenSettingsSheet={() => setSettingsOpen(true)}
            onOpenMaqtha={openMaqtha}
            onPrevMaqtha={handlePrevMaqtha}
            onNextMaqtha={handleNextMaqtha}
            onSetStatus={(st) => setStatus(activeEntry.maqtha.id, st)}
            onRateAnki={(rating) => rateAnki(activeEntry.maqtha.id, rating)}
            onScheduleAnkiCustom={(amount, unit) =>
              scheduleAnkiCustom(activeEntry.maqtha.id, amount, unit)
            }
            onResetAnkiSchedule={() => resetAnkiSchedule(activeEntry.maqtha.id)}
            onIncrementTikrar={() => incrementTikrar(activeEntry.maqtha.id)}
            onResetTikrar={() => resetTikrar(activeEntry.maqtha.id)}
            onSaveHasyiyah={(val) => setHasyiyah(activeEntry.maqtha.id, val)}
          />
        )}

        {activeTab === 'murajaah' && (
          <MurajaahView
            dueList={stats.dueList}
            upcomingList={stats.upcomingList}
            mutqinCount={stats.mutqinCount}
            totalMaqtha={stats.totalMaqtha}
            nowTick={stats.nowTick}
            onOpenMaqtha={(kid, mid) => openMaqtha(kid, mid)}
            onStartFirstKitab={() => setActiveTab('hafal')}
          />
        )}

        {activeTab !== 'hafal' && (
          <BottomNav
            activeTab={activeTab}
            onSelectTab={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }}
            raguCount={stats.dueCount}
          />
        )}

        <SettingsSheet
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          settings={store.settings}
          onUpdateSettings={updateSettings}
          focusMode={focusMode}
          onToggleFocusMode={
            activeTab === 'hafal'
              ? () => {
                  setFocusMode((v) => !v);
                  setSettingsOpen(false);
                }
              : undefined
          }
        />

        <KitabListSheet
          open={kitabSheetOpen}
          onClose={() => setKitabSheetOpen(false)}
          currentKitabId={activeEntry.kitab.id}
          currentMaqthaId={activeEntry.maqtha.id}
          getMaqthaProgress={getMaqthaProgress}
          onSelectMaqtha={(kid, mid) => openMaqtha(kid, mid)}
        />

        <AccountSheet
          open={accountSheetOpen}
          onClose={() => setAccountSheetOpen(false)}
          isConfigured={cloud.isConfigured}
          user={cloud.user}
          syncState={cloud.syncState}
          lastSyncedAt={cloud.lastSyncedAt}
          syncError={cloud.syncError}
          isOnline={cloud.isOnline}
          onSignIn={cloud.signInWithEmail}
          onSignUp={cloud.signUpWithEmail}
          onResendConfirm={cloud.resendConfirmationEmail}
          onSignOut={cloud.signOut}
          onSyncNow={cloud.syncNow}
        />
      </div>
    </div>
  );
}

export default App;
