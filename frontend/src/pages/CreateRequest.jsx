import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';

export default function CreateRequest() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    requester_name: '',
    blood_group: 'O-',
    units: 1,
    urgency: 'CRITICAL',
    area: 'Koramangala',
    hospital: "St. John's Medical College Hospital",
    network_type: 'direct'
  });
  const [error, setError] = useState('');

  function updateField(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await api.createRequest(form);
      navigate('/track');
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    }
  }

  return (
    <div className="mx-auto max-w-lg rounded border bg-white p-6">
      <h1 className="mb-4 text-xl font-bold">Create Emergency Blood Request</h1>
      {error && <p className="mb-3 rounded bg-red-50 p-2 text-xs text-red-700">{error}</p>}

      <form onSubmit={handleSubmit} className="space-y-3 text-sm">
        <input
          name="requester_name"
          placeholder="Patient / Requester Name"
          value={form.requester_name}
          onChange={updateField}
          required
          className="w-full rounded border px-3 py-2"
        />

        <div className="grid grid-cols-3 gap-2">
          <select
            name="blood_group"
            value={form.blood_group}
            onChange={updateField}
            className="rounded border px-3 py-2"
          >
            {['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'].map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>

          <input
            name="units"
            type="number"
            min="1"
            max="10"
            value={form.units}
            onChange={updateField}
            className="rounded border px-3 py-2"
          />

          <select
            name="urgency"
            value={form.urgency}
            onChange={updateField}
            className="rounded border px-3 py-2"
          >
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="NORMAL">NORMAL</option>
          </select>
        </div>

        <input
          name="area"
          placeholder="Area"
          value={form.area}
          onChange={updateField}
          required
          className="w-full rounded border px-3 py-2"
        />

        <input
          name="hospital"
          placeholder="Hospital Name"
          value={form.hospital}
          onChange={updateField}
          required
          className="w-full rounded border px-3 py-2"
        />

        <select
          name="network_type"
          value={form.network_type}
          onChange={updateField}
          className="w-full rounded border px-3 py-2"
        >
          <option value="direct">Direct Patient-Donor</option>
          <option value="thalassemia_care">Thalassemia Care Group</option>
          <option value="sickle_cell_support">Sickle Cell Support Group</option>
        </select>

        <button type="submit" className="w-full rounded bg-red-600 py-2 font-medium text-white">
          Submit Request
        </button>
      </form>
    </div>
  );
}
