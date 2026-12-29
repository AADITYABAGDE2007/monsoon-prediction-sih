import React, { Suspense, lazy, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import TopNavbar from './components/layout/TopNavbar';
import AppSidebar from './components/layout/AppSidebar';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/auth/ProtectedRoute';

// Route-level code splitting for fast initial load
const LandingPage = lazy(() => import('./pages/LandingPage'));
const Register = lazy(() => import('./pages/auth/Register'));
const Login = lazy(() => import('./pages/auth/Login'));

// Core Pages
const Dashboard = lazy(() => import('./pages/Dashboard'));
const LocationSelection = lazy(() => import('./pages/LocationSelection'));
const OnsetPage = lazy(() => import('./pages/OnsetPage'));
const ForecastPage = lazy(() => import('./pages/ForecastPage'));
const BreakPage = lazy(() => import('./pages/BreakPage'));
const CropAdvisoryPage = lazy(() => import('./pages/CropAdvisoryPage'));
const AlertsCenter = lazy(() => import('./pages/AlertsCenter'));
const HyperlocalMap = lazy(() => import('./pages/HyperlocalMap'));
const HistoricalAnalysis = lazy(() => import('./pages/HistoricalAnalysis'));
const ClimateSignalsPage = lazy(() => import('./pages/ClimateSignalsPage'));
const MethodologyPage = lazy(() => import('./pages/MethodologyPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const Explainability = lazy(() => import('./pages/Explainability'));

// Internal Monitoring Console
const ResearchOverview = lazy(() => import('./pages/researcher/ResearchOverview'));
const ModelPerformance = lazy(() => import('./pages/researcher/ModelPerformance'));
const DataQualityPage = lazy(() => import('./pages/researcher/DataQualityPage'));

function RouteLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="flex items-center gap-3 text-sm font-semibold text-[#174B37]">
        <span className="w-5 h-5 border-2 border-[#174B37] border-t-transparent rounded-full animate-spin" />
        <span>Loading...</span>
      </div>
    </div>
  );
}

function AppShell() {
  const { user } = useApp();
  const { pathname } = useLocation();
  const isStandalonePage = pathname === '/' || pathname === '/login' || pathname === '/register';
  const showAppShell = Boolean(user) && !isStandalonePage;

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mm_sidebar_open') !== 'false';
    } catch {
      return true;
    }
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('mm_sidebar_open', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F7F9F6] text-[#14241D]">
      {showAppShell && (
        <TopNavbar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={toggleSidebar}
          mobileSidebarOpen={mobileSidebarOpen}
          onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
        />
      )}

      <div className="flex flex-1 min-h-0">
        {showAppShell && (
          <AppSidebar
            isOpen={sidebarOpen}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
          />
        )}

        <main className="flex-1 min-w-0 bg-[#F7F9F6] flex flex-col justify-between overflow-x-hidden">
          <div className="flex-1">
            <Suspense fallback={<RouteLoader />}>
              <Routes>
                {/* Public */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/register" element={<Register />} />
                <Route path="/login" element={<Login />} />

                {/* Authenticated App */}
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/location" element={<ProtectedRoute><LocationSelection /></ProtectedRoute>} />
                <Route path="/onset" element={<ProtectedRoute><OnsetPage /></ProtectedRoute>} />
                <Route path="/forecast" element={<ProtectedRoute><ForecastPage /></ProtectedRoute>} />
                <Route path="/break" element={<ProtectedRoute><BreakPage /></ProtectedRoute>} />
                <Route path="/advisory" element={<ProtectedRoute><CropAdvisoryPage /></ProtectedRoute>} />
                <Route path="/alerts" element={<ProtectedRoute><AlertsCenter /></ProtectedRoute>} />
                <Route path="/map" element={<ProtectedRoute><HyperlocalMap /></ProtectedRoute>} />
                <Route path="/history" element={<ProtectedRoute><HistoricalAnalysis /></ProtectedRoute>} />
                <Route path="/climate-signals" element={<ProtectedRoute><ClimateSignalsPage /></ProtectedRoute>} />
                <Route path="/methodology" element={<ProtectedRoute><MethodologyPage /></ProtectedRoute>} />
                <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
                <Route path="/explainability" element={<ProtectedRoute><Explainability /></ProtectedRoute>} />

                {/* Restricted Monitoring Routes */}
                <Route
                  path="/researcher"
                  element={
                    <ProtectedRoute allowedRoles={['researcher', 'admin']}>
                      <ResearchOverview />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/researcher/models"
                  element={
                    <ProtectedRoute allowedRoles={['researcher', 'admin']}>
                      <ModelPerformance />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/researcher/data-quality"
                  element={
                    <ProtectedRoute allowedRoles={['researcher', 'admin']}>
                      <DataQualityPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </div>

          {showAppShell && <Footer />}
        </main>
      </div>
    </div>
  );
}

function AppContent() {
  return (
    <Router>
      <AppShell />
    </Router>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
