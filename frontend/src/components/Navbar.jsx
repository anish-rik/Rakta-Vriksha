import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { USE_LOCAL_MOCK } from '../services/api';

export default function Navbar() {
  const { user, logoutUser } = useAuth();

  return (
    <nav className="border-b bg-white px-4 py-3">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <Link to="/" className="font-bold text-red-700">
            Rakta Vriksha
          </Link>
          {USE_LOCAL_MOCK && (
            <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
              MOCK MODE
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm">
          <Link to="/search" className="hover:underline">
            Search Donors
          </Link>
          <Link to="/request/new" className="hover:underline">
            Create Request
          </Link>
          <Link to="/track" className="hover:underline">
            Track Requests
          </Link>
          <Link to="/donor" className="hover:underline">
            Donor Dashboard
          </Link>
          {user ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-600">
                {user.name} ({user.role})
              </span>
              <button
                onClick={logoutUser}
                className="rounded border px-2 py-1 text-xs hover:bg-gray-100"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link to="/auth" className="rounded bg-red-600 px-3 py-1 text-white">
              Login / Register
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
