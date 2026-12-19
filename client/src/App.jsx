import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import AuthModal from './components/AuthModal';
import CustomGameModal from './components/CustomGameModal';
import ProModal from './components/ProModal';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import PlayPage from './pages/PlayPage';
import Chess3DPage from './pages/Chess3DPage';
import ArcadePage from './pages/ArcadePage';
import TournamentsLeaderboardPage from './pages/TournamentsLeaderboardPage';
import AnalysisPage from './pages/AnalysisPage';
import PuzzlesPage from './pages/PuzzlesPage';
import { FriendsPage, SettingsPage } from './pages/FriendsSettingsPage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AuthModal />
        <CustomGameModal />
        <ProModal />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/play" element={<PlayPage />} />
          <Route path="/play/:mode" element={<PlayPage />} />
          <Route path="/chess-3d" element={<Chess3DPage />} />
          <Route path="/arcade" element={<ArcadePage />} />
          <Route path="/tournaments" element={<Navigate to="/leaderboard" replace />} />
          <Route path="/leaderboard" element={<TournamentsLeaderboardPage />} />
          <Route path="/analysis/:gameId" element={<AnalysisPage />} />
          <Route path="/puzzles" element={<PuzzlesPage />} />
          <Route path="/friends" element={<FriendsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
