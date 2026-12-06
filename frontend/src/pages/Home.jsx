import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { loginUser } = useAuth();

  function quickSwitch(role, name, donorId = null) {
    loginUser({ id: `quick_${role}`, name, email: `${role.toLowerCase()}@rakta.local`, role, donorId });
  }

  return (
    <div className="space-y-6">
      <section className="rounded border bg-white p-6">
        <h1 className="text-2xl font-bold text-red-700">Rakta Vriksha — MVP Sandbox</h1>
        <p className="mt-2 text-sm text-gray-600">
          Multi-network blood donor platform connecting blood banks, direct patient-donor matching,
          and disease-specific donor groups (Thalassemia, Sickle Cell) with end-to-end request tracking.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <Link to="/search" className="rounded bg-red-600 px-4 py-2 text-sm text-white">
            Find Compatible Donors
          </Link>
          <Link to="/request/new" className="rounded border border-red-600 px-4 py-2 text-sm text-red-600">
            Raise Blood Request
          </Link>
          <Link to="/track" className="rounded border px-4 py-2 text-sm">
            Track Request Lifecycle
          </Link>
        </div>
      </section>

      <section className="rounded border bg-white p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
          Quick Role Switcher (Dev Testing)
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={() => quickSwitch('DONOR', 'Aarav', 'dnr_001')}
            className="rounded border px-3 py-1.5 text-sm hover:bg-gray-100"
          >
            Act as Donor (Aarav - dnr_001)
          </button>
          <button
            onClick={() => quickSwitch('PATIENT', 'Rohan')}
            className="rounded border px-3 py-1.5 text-sm hover:bg-gray-100"
          >
            Act as Patient (Rohan)
          </button>
          <button
            onClick={() => quickSwitch('ADMIN', 'Admin Coordinator')}
            className="rounded border px-3 py-1.5 text-sm hover:bg-gray-100"
          >
            Act as Admin
          </button>
        </div>
      </section>
    </div>
  );
}
