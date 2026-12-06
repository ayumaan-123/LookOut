const STORAGE_KEY = 'lookout.student-scholarship-profile.v2';

export const EMPTY_PROFILE = {
  fullName: '',
  institution: '',
  course: 'B.Tech',
  branch: 'Computer Engineering',
  year: '2',
  state: 'Maharashtra',
  domicileStatus: 'Maharashtra domicile',
  category: 'OBC',
  incomeBand: '',
  academicScore: '',
  disability: false,
  firstGen: false,
  documents: {
    incomeCertificate: false,
    casteValidity: false,
    domicile: false,
    bonafide: false,
    marksheets: false,
    bankPassbook: false,
  },
};

export function loadStudentProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved && typeof saved === 'object' ? { ...EMPTY_PROFILE, ...saved, documents: { ...EMPTY_PROFILE.documents, ...saved.documents } } : EMPTY_PROFILE;
  } catch { return EMPTY_PROFILE; }
}

export function saveStudentProfile(profile) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch { /* storage can be disabled */ }
}

export function sanitizeProfileForServer(profile) {
  if (!profile) return null;
  const { fullName: _fullName, ...safe } = profile;
  return Object.fromEntries(Object.entries(safe).filter(([, value]) => value !== '' && value !== null && value !== undefined));
}

export function profileSummary(profile) {
  const study = [profile.course, profile.branch].filter(Boolean).join(' ');
  const year = profile.year ? `Year ${profile.year}` : null;
  return [study, year, profile.category, profile.state].filter(Boolean).join(' · ') || 'Student scholarship profile';
}