/**
 * Masks a phone number for privacy in public search results.
 * Example: "+919876543210" -> "+91 98****3210"
 */
function maskPhone(phone) {
  if (!phone) return '';
  const cleaned = String(phone).replace(/\s+/g, '');
  if (cleaned.length <= 6) return '******';

  const prefix = cleaned.startsWith('+91') ? '+91 ' : '';
  const digits = cleaned.startsWith('+91') ? cleaned.slice(3) : cleaned;

  if (digits.length < 6) {
    return `${prefix}${digits[0]}****${digits.slice(-1)}`;
  }

  const firstTwo = digits.slice(0, 2);
  const lastFour = digits.slice(-4);
  return `${prefix}${firstTwo}****${lastFour}`;
}

module.exports = { maskPhone };
