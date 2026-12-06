import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import AuthPage from './pages/AuthPage';
import DonorDashboard from './pages/DonorDashboard';
import SearchDonors from './pages/SearchDonors';
import CreateRequest from './pages/CreateRequest';
import TrackRequest from './pages/TrackRequest';

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/donor" element={<DonorDashboard />} />
          <Route path="/search" element={<SearchDonors />} />
          <Route path="/request/new" element={<CreateRequest />} />
          <Route path="/track" element={<TrackRequest />} />
        </Routes>
      </main>
    </div>
  );
}
