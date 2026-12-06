import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import DonorCard from '../components/DonorCard';

const BLOOD_GROUPS = ['', 'O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

export default function SearchDonors() {
  const [bloodGroup, setBloodGroup] = useState('');
  const [area, setArea] = useState('');
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(false);

  async function handleSearch(e) {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const params = {};
      if (bloodGroup) params.blood_group = bloodGroup;
      if (area) params.area = area;
      const res = await api.searchDonors(params);
      setDonors(res.donors || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    handleSearch();
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Search Compatible Donors</h1>

      <form onSubmit={handleSearch} className="flex flex-wrap gap-3 rounded border bg-white p-4">
        <select
          value={bloodGroup}
          onChange={(e) => setBloodGroup(e.target.value)}
          className="rounded border px-3 py-2 text-sm"
        >
          {BLOOD_GROUPS.map((bg) => (
            <option key={bg} value={bg}>
              {bg || 'All Blood Groups'}
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Area (e.g., Koramangala)"
          value={area}
          onChange={(e) => setArea(e.target.value)}
          className="flex-1 rounded border px-3 py-2 text-sm"
        />

        <button type="submit" className="rounded bg-red-600 px-4 py-2 text-sm text-white">
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {donors.map((d) => (
          <DonorCard key={d.id} donor={d} />
        ))}
        {!loading && donors.length === 0 && (
          <p className="text-sm text-gray-500">No eligible available donors matched your filters.</p>
        )}
      </div>
    </div>
  );
}
