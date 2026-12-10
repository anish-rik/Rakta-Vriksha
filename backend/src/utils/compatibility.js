/**
 * ABO/Rh blood group compatibility matrix.
 * Key = recipient blood group, Value = array of compatible donor blood groups.
 */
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

/**
 * Returns list of donor blood groups compatible with the recipient's blood group.
 */
function getCompatibleDonors(recipientBloodGroup) {
  if (!recipientBloodGroup) return [];
  const normalized = recipientBloodGroup.trim().toUpperCase();
  return COMPATIBLE_DONORS[normalized] || [];
}

/**
 * Checks whether a donor blood group can donate to a recipient blood group.
 */
function isCompatible(donorGroup, recipientGroup) {
  const compatible = getCompatibleDonors(recipientGroup);
  return compatible.includes((donorGroup || '').trim().toUpperCase());
}

module.exports = {
  COMPATIBLE_DONORS,
  getCompatibleDonors,
  getCompatibleDonorGroups: getCompatibleDonors,
  isCompatible
};
