import usersData from '../../../Local_Test/data/users.json';
import donorsData from '../../../Local_Test/data/donors.json';
import requestsData from '../../../Local_Test/data/requests.json';
import banksData from '../../../Local_Test/data/blood_banks.json';

const COMPATIBLE_DONORS = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+']
};

function maskPhone(phone) {
  if (!phone) return '';
  const cleaned = String(phone).replace(/\s+/g, '');
  if (cleaned.length <= 6) return '******';
  const prefix = cleaned.startsWith('+91') ? '+91 ' : '';
  const digits = cleaned.startsWith('+91') ? cleaned.slice(3) : cleaned;
  if (digits.length < 6) return `${prefix}${digits[0]}****${digits.slice(-1)}`;
  return `${prefix}${digits.slice(0, 2)}****${digits.slice(-4)}`;
}

function checkEligibility(lastDonationDate) {
  if (!lastDonationDate) {
    return { eligible: true, daysSinceLastDonation: null, daysRemaining: 0 };
  }
  const last = new Date(lastDonationDate);
  const daysSince = Math.max(0, Math.floor((Date.now() - last.getTime()) / (1000 * 60 * 60 * 24)));
  const daysRemaining = Math.max(0, 90 - daysSince);
  return { eligible: daysSince >= 90, daysSinceLastDonation: daysSince, daysRemaining };
}

// Mutable in-memory copies for interactive offline testing
const mockDonors = donorsData.map((d) => ({ ...d }));
const mockRequests = requestsData.map((r) => ({ ...r }));

function formatDonor(d) {
  return {
    ...d,
    phone: maskPhone(d.phone),
    eligibility: checkEligibility(d.last_donation_date)
  };
}

export const mockApi = {
  async login({ email }) {
    const user = usersData.find((u) => u.email === email) || usersData[0];
    const donor = mockDonors.find((d) => d.user_id === user.id);
    return {
      token: 'mock-jwt-token',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        donorId: donor?.id || null
      }
    };
  },

  async register(payload) {
    const newId = `usr_${Date.now()}`;
    let donorId = null;
    if (payload.role === 'DONOR') {
      donorId = `dnr_${Date.now()}`;
      mockDonors.push({
        id: donorId,
        user_id: newId,
        name: payload.name,
        phone: payload.phone,
        blood_group: payload.blood_group || 'O+',
        area: payload.area || 'Koramangala',
        last_donation_date: payload.last_donation_date || null,
        available: true,
        verified: false,
        networks: payload.networks || ['direct']
      });
    }
    return {
      token: 'mock-jwt-token',
      user: {
        id: newId,
        name: payload.name,
        email: payload.email,
        role: payload.role || 'PATIENT',
        donorId
      }
    };
  },

  async searchDonors({ blood_group, area } = {}) {
    const compatible = blood_group ? COMPATIBLE_DONORS[blood_group.toUpperCase()] || [] : null;
    const results = mockDonors
      .filter((d) => {
        if (compatible && !compatible.includes(d.blood_group.toUpperCase())) return false;
        if (area && !d.area.toLowerCase().includes(area.toLowerCase())) return false;
        return true;
      })
      .map(formatDonor)
      .filter((d) => d.available && d.eligibility.eligible);

    return { count: results.length, donors: results };
  },

  async getDonor(id) {
    const d = mockDonors.find((item) => item.id === id);
    if (!d) throw new Error('Donor not found');
    return formatDonor(d);
  },

  async updateAvailability(id, available) {
    const d = mockDonors.find((item) => item.id === id);
    if (!d) throw new Error('Donor not found');
    d.available = available;
    return formatDonor(d);
  },

  async listRequests() {
    return {
      count: mockRequests.length,
      requests: mockRequests.map((r) => {
        const donor = mockDonors.find((d) => d.id === r.matched_donor_id);
        return { ...r, matched_donor: donor ? formatDonor(donor) : null };
      })
    };
  },

  async createRequest(payload) {
    const req = {
      id: `req_${Date.now()}`,
      requester_name: payload.requester_name,
      blood_group: payload.blood_group.toUpperCase(),
      units: Number(payload.units) || 1,
      urgency: payload.urgency || 'NORMAL',
      area: payload.area,
      hospital: payload.hospital,
      network_type: payload.network_type || 'direct',
      status: 'GENERATED',
      matched_donor_id: null,
      matched_donor: null,
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
    };
    mockRequests.unshift(req);
    return req;
  },

  async updateRequestStatus(id, { status, matched_donor_id }) {
    const req = mockRequests.find((r) => r.id === id);
    if (!req) throw new Error('Request not found');
    req.status = status;
    if (matched_donor_id !== undefined) req.matched_donor_id = matched_donor_id;
    const donor = mockDonors.find((d) => d.id === req.matched_donor_id);
    return { ...req, matched_donor: donor ? formatDonor(donor) : null };
  },

  async listBanks() {
    return { count: banksData.length, banks: banksData };
  }
};
