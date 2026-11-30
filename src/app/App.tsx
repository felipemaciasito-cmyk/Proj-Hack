import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingState } from '@/components/feedback/feedback';
import { usePersistStatus } from '@/lib/persistence/storage';
import { prefersReducedMotion, usePreferences } from '@/store/preferences';
import { ErrorBoundary } from './ErrorBoundary';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { NotFoundPage } from './NotFoundPage';

const AcademyPage = lazy(() => import('@/features/academy/AcademyPage').then((m) => ({ default: m.AcademyPage })));
const DayPage = lazy(() => import('@/features/academy/DayPage').then((m) => ({ default: m.DayPage })));
const LabPage = lazy(() => import('@/features/laboratory/LabPage').then((m) => ({ default: m.LabPage })));
const CyberPage = lazy(() => import('@/features/cyber-range/CyberPage').then((m) => ({ default: m.CyberPage })));
const CyberScenarioPage = lazy(() => import('@/features/cyber-range/CyberScenarioPage').then((m) => ({ default: m.CyberScenarioPage })));
const SimulatorPage = lazy(() => import('@/features/simulator/SimulatorPage').then((m) => ({ default: m.SimulatorPage })));
const SessionPage = lazy(() => import('@/features/simulator/SessionPage').then((m) => ({ default: m.SessionPage })));
const DebriefPage = lazy(() => import('@/features/simulator/DebriefPage').then((m) => ({ default: m.DebriefPage })));
const ProgressPage = lazy(() => import('@/features/progress/ProgressPage').then((m) => ({ default: m.ProgressPage })));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));

const usePreferenceAttributes = () => {
  const { motion, textSize } = usePreferences();
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.motion = prefersReducedMotion(motion) ? 'reduced' : 'full';
    root.dataset.text = textSize;
  }, [motion, textSize]);
};

const RoutedContent = () => {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary resetKey={pathname}>
      <Suspense fallback={<LoadingState />}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/academy" element={<AcademyPage />} />
          <Route path="/academy/:dayId" element={<DayPage />} />
          <Route path="/lab" element={<LabPage />} />
          <Route path="/lab/:tool" element={<LabPage />} />
          <Route path="/cyber" element={<CyberPage />} />
          <Route path="/cyber/:scenarioId" element={<CyberScenarioPage />} />
          <Route path="/simulator" element={<SimulatorPage />} />
          <Route path="/simulator/session" element={<SessionPage />} />
          <Route path="/simulator/debrief/:sessionId" element={<DebriefPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
};

export const App = () => {
  usePreferenceAttributes();
  const hydrated = usePersistStatus((s) => s.hydrated);
  return (
    <HashRouter>
      <AppShell>{hydrated ? <RoutedContent /> : <LoadingState label="Lecture de la sauvegarde locale…" />}</AppShell>
    </HashRouter>
  );
};
