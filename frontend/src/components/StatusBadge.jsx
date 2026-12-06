import React from 'react';

const STATUS_STYLES = {
  GENERATED: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  DONOR_FOUND: 'bg-blue-100 text-blue-800 border-blue-300',
  IN_PROGRESS: 'bg-purple-100 text-purple-800 border-purple-300',
  FULFILLED: 'bg-green-100 text-green-800 border-green-300',
  CLOSED: 'bg-gray-200 text-gray-800 border-gray-300',
  CANCELLED: 'bg-red-100 text-red-800 border-red-300',
  EXPIRED: 'bg-orange-100 text-orange-800 border-orange-300'
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-gray-100 text-gray-800 border-gray-300';
  return (
    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      {status}
    </span>
  );
}
