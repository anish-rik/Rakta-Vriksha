import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: 'aarav@rakta.local',
    password: 'password123',
    phone: '+919876543210',
    role: 'DONOR',
    blood_group: 'O-',
    area: 'Koramangala',
    last_donation_date: ''
  });
  const [error, setError] = useState('');
  const { loginUser } = useAuth();
  const navigate = useNavigate();

  function updateField(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const res =
        mode === 'login'
          ? await api.login({ email: form.email, password: form.password })
          : await api.register(form);
      loginUser(res.user, res.token);
      navigate(res.user.role === 'DONOR' ? '/donor' : '/track');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Authentication failed');
    }
  }

  return (
    <div className="mx-auto max-w-md rounded border bg-white p-6">
      <div className="mb-4 flex gap-2 border-b pb-3">
        <button
          onClick={() => setMode('login')}
          className={`px-3 py-1 text-sm font-medium ${mode === 'login' ? 'bg-red-600 text-white rounded' : ''}`}
        >
          Login
        </button>
        <button
          onClick={() => setMode('register')}
          className={`px-3 py-1 text-sm font-medium ${mode === 'register' ? 'bg-red-600 text-white rounded' : ''}`}
        >
          Register
        </button>
      </div>

      {error && <p className="mb-3 rounded bg-red-50 p-2 text-xs text-red-700">{error}</p>}

      <form onSubmit={handleSubmit} className="space-y-3 text-sm">
        {mode === 'register' && (
          <>
            <input
              name="name"
              placeholder="Full Name"
              value={form.name}
              onChange={updateField}
              required
              className="w-full rounded border px-3 py-2"
            />
            <input
              name="phone"
              placeholder="Phone (+91...)"
              value={form.phone}
              onChange={updateField}
              required
              className="w-full rounded border px-3 py-2"
            />
            <select
              name="role"
              value={form.role}
              onChange={updateField}
              className="w-full rounded border px-3 py-2"
            >
              <option value="DONOR">Donor</option>
              <option value="PATIENT">Patient / Requester</option>
            </select>
            {form.role === 'DONOR' && (
              <div className="grid grid-cols-2 gap-2">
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
                  name="area"
                  placeholder="Area"
                  value={form.area}
                  onChange={updateField}
                  required
                  className="rounded border px-3 py-2"
                />
              </div>
            )}
          </>
        )}

        <input
          name="email"
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={updateField}
          required
          className="w-full rounded border px-3 py-2"
        />
        <input
          name="password"
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={updateField}
          required
          className="w-full rounded border px-3 py-2"
        />

        <button type="submit" className="w-full rounded bg-red-600 py-2 font-medium text-white">
          {mode === 'login' ? 'Sign In' : 'Create Account'}
        </button>
      </form>
    </div>
  );
}
