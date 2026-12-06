import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import StatusBadge from '../components/StatusBadge';

const NEXT_STEP = {
  GENERATED: 'DONOR_FOUND',
  DONOR_FOUND: 'IN_PROGRESS',
  IN_PROGRESS: 'FULFILLED',
  FULFILLED: 'CLOSED'
};

export default function TrackRequest() {
  const [requests, setRequests] = useState([]);
  const [donorIdInput, setDonorIdInput] = useState('dnr_001');
  const [error, setError] = useState('');

  async function loadRequests() {
    const res = await api.listRequests();
    setRequests(res.requests || []);
  }

  useEffect(() => {
    loadRequests();
  }, []);

  async function advanceStatus(req) {
    setError('');
    const nextStatus = NEXT_STEP[req.status];
    if (!nextStatus) return;

    try {
      const payload = { status: nextStatus };
      if (nextStatus === 'DONOR_FOUND') {
        payload.matched_donor_id = donorIdInput || 'dnr_001';
      }
      await api.updateRequestStatus(req.id, payload);
      await loadRequests();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">Request Lifecycle Tracker</h1>
        <div className="flex items-center gap-2 text-xs">
          <label>Default Match Donor ID:</label>
          <input
            value={donorIdInput}
            onChange={(e) => setDonorIdInput(e.target.value)}
            className="w-28 rounded border px-2 py-1"
          />
        </div>
      </div>

      {error && <p className="rounded bg-red-50 p-2 text-xs text-red-700">{error}</p>}

      <div className="space-y-3">
        {requests.map((r) => {
          const next = NEXT_STEP[r.status];
          return (
            <div key={r.id} className="rounded border bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold">{r.requester_name}</span> needs{' '}
                  <span className="font-bold text-red-700">{r.blood_group}</span> ({r.units} units)
                  <p className="text-xs text-gray-500">
                    {r.hospital} • {r.area} • Network: {r.network_type}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </div>

              {r.matched_donor && (
                <p className="mt-2 text-xs text-blue-700">
                  Matched Donor: {r.matched_donor.name} ({r.matched_donor.blood_group}) — {r.matched_donor.phone}
                </p>
              )}

              {next && (
                <button
                  onClick={() => advanceStatus(r)}
                  className="mt-3 rounded border border-gray-300 px-3 py-1 text-xs font-medium hover:bg-gray-100"
                >
                  Advance to {next}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
