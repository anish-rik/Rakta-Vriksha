import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function DonorDashboard() {
  const { user } = useAuth();
  const donorId = user?.donorId || 'dnr_001';
  const [donor, setDonor] = useState(null);
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState('');

  async function loadDashboard() {
    try {
      const [d, reqRes] = await Promise.all([api.getDonor(donorId), api.listRequests()]);
      setDonor(d);
      setRequests(reqRes.requests || []);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, [donorId]);

  async function toggleAvailability() {
    if (!donor) return;
    const updated = await api.updateAvailability(donor.id, !donor.available);
    setDonor(updated);
  }

  if (error) return <p className="text-sm text-red-600">Error: {error}</p>;
  if (!donor) return <p className="text-sm text-gray-500">Loading donor profile...</p>;

  return (
    <div className="space-y-6">
      <div className="rounded border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">{donor.name} — Donor Dashboard</h1>
            <p className="text-sm text-gray-600">
              Blood Group: <strong>{donor.blood_group}</strong> | Area: {donor.area}
            </p>
          </div>
          <button
            onClick={toggleAvailability}
            className={`rounded px-4 py-2 text-sm font-medium text-white ${
              donor.available ? 'bg-green-600' : 'bg-gray-500'
            }`}
          >
            {donor.available ? 'Available (Click to Pause)' : 'Unavailable (Click to Activate)'}
          </button>
        </div>

        <div className="mt-4 rounded bg-gray-50 p-3 text-sm">
          <p>
            <strong>90-Day Eligibility:</strong>{' '}
            {donor.eligibility?.eligible
              ? 'Eligible to donate now'
              : `Cooldown active — ${donor.eligibility?.daysRemaining} days remaining`}
          </p>
          {donor.last_donation_date && (
            <p className="text-xs text-gray-500">
              Last donation: {donor.last_donation_date} ({donor.eligibility?.daysSinceLastDonation} days ago)
            </p>
          )}
        </div>
      </div>

      <div className="rounded border bg-white p-5">
        <h2 className="mb-3 font-semibold">Active Incoming Requests</h2>
        <div className="space-y-2">
          {requests.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded border p-3 text-sm">
              <div>
                <span className="font-medium">{r.blood_group}</span> ({r.units} units) — {r.hospital} ({r.area})
              </div>
              <StatusBadge status={r.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
