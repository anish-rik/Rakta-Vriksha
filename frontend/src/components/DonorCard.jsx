import React from 'react';

export default function DonorCard({ donor, onSelect }) {
  return (
    <div className="flex flex-col justify-between rounded border bg-white p-4 shadow-sm">
      <div>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">{donor.name}</h3>
          <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800">
            {donor.blood_group}
          </span>
        </div>
        <p className="mt-1 text-sm text-gray-600">Area: {donor.area}</p>
        <p className="text-sm text-gray-600">Phone: {donor.phone}</p>
        <p className="mt-1 text-xs text-gray-500">
          Networks: {(donor.networks || []).join(', ')}
        </p>
        <p className="mt-1 text-xs">
          {donor.eligibility?.eligible ? (
            <span className="text-green-700">Eligible to donate</span>
          ) : (
            <span className="text-amber-700">
              Cooldown: {donor.eligibility?.daysRemaining} days left
            </span>
          )}
        </p>
      </div>

      {onSelect && (
        <button
          onClick={() => onSelect(donor)}
          className="mt-3 rounded border border-red-600 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
        >
          Select Donor
        </button>
      )}
    </div>
  );
}
