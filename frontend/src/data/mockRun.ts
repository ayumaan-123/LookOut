export type StudentProfile = {
  course: string;
  year: string;
  state: string;
  category: string;
  income: string;
  interests: string[];
};

export const defaultProfile: StudentProfile = {
  course: "B.Tech CE",
  year: "2nd Year",
  state: "Maharashtra",
  category: "Open",
  income: "₹2.5L–₹5L",
  interests: ["Engineering", "Research"],
};

export const buildings = [
  { id: "townhall", name: "Town Hall", status: "Run complete", position: [0, 0, 0], kind: "townhall", accent: "#56d7b4" },
  { id: "nsp", name: "NSP Hall", status: "✓ 31 found", position: [-4.7, 0, -2.3], kind: "spires", accent: "#74d9ff" },
  { id: "state", name: "State Scholarships", status: "✓ 12 found", position: [4.6, 0, -2.5], kind: "state", accent: "#ffcf62" },
  { id: "watch", name: "Watchtower", status: "✓ done", position: [7.2, 0, 1.7], kind: "watch", accent: "#ff7f73" },
  { id: "private", name: "Private & Foundation", status: "1 source failed", position: [-7, 0, 1.7], kind: "private", accent: "#f6a8ff" },
  { id: "library", name: "Library", status: "✓ archived", position: [-4.2, 0, 4.5], kind: "library", accent: "#a8c3ff" },
  { id: "opportunities", name: "Opportunities", status: "✓ 8 found", position: [4.2, 0, 4.7], kind: "hub", accent: "#68e0c5" },
  { id: "cafeteria", name: "Cafeteria", status: "4 agents idle", position: [0, 0, 6.6], kind: "cafeteria", accent: "#ffba78" },
];

export const agents = [
  { id: "tara", name: "Mayor Tara", color: "#f2c94c", offset: 0 },
  { id: "scout", name: "Scout", color: "#61dafb", offset: 0.24 },
  { id: "libby", name: "Libby", color: "#f299ff", offset: 0.5 },
  { id: "gita", name: "Gita", color: "#58e0a7", offset: 0.74 },
];

export const runEvents = [
  { id: "e1", time: "09:41:02", agent: "Mayor Tara", text: "opened a read-only discovery run" },
  { id: "e2", time: "09:41:05", agent: "Scout", text: "scanned the National Scholarship Portal index" },
  { id: "e3", time: "09:41:09", agent: "Gita", text: "checked Maharashtra source coverage" },
  { id: "e4", time: "09:41:13", agent: "Libby", text: "verified source links and listed deadlines" },
  { id: "e5", time: "09:41:17", agent: "Scout", text: "flagged one source that needs a manual recheck" },
  { id: "e6", time: "09:41:22", agent: "Gita", text: "compared eligibility with the active profile" },
  { id: "e7", time: "09:41:27", agent: "Libby", text: "assembled read-only Application Kits" },
  { id: "e8", time: "09:41:31", agent: "Mayor Tara", text: "closed the run with four sources processed" },
];

export const opportunities = [
  {
    id: "nsp-central",
    buildingId: "nsp",
    title: "National Scholarship Portal listings",
    provider: "Government of India",
    sourceUrl: "https://scholarships.gov.in/",
    lastVerified: "2026-12-06T06:55:10Z",
    deadline: null,
    flags: ["Deadline must be checked on the official listing"],
    affinity: ["Engineering", "Maharashtra", "B.Tech CE"],
    documents: ["Academic marksheets", "Income certificate if the scheme requires it", "Bank details in the applicant's own name"],
    criteria: ["Scheme-specific criteria vary", "Institution and course must be eligible on the official portal"],
    steps: ["Open the official source link", "Choose the relevant academic year", "Read the scheme guidelines", "Prepare only the documents listed by the official portal"],
  },
  {
    id: "mahadbt",
    buildingId: "state",
    title: "MahaDBT scholarship catalogue",
    provider: "Government of Maharashtra",
    sourceUrl: "https://mahadbt.maharashtra.gov.in/",
    lastVerified: "2026-12-06T06:55:10Z",
    deadline: null,
    flags: ["Category and department rules require source confirmation"],
    affinity: ["Maharashtra", "Engineering", "₹2.5L–₹5L"],
    documents: ["Domicile evidence if required", "Academic records", "Income certificate where applicable"],
    criteria: ["Maharashtra residency may be required", "Department-specific eligibility applies"],
    steps: ["Open the official source link", "Select the relevant department", "Read the scheme eligibility", "Follow the official portal instructions without sharing credentials with Lookout"],
  },
  {
    id: "aicte",
    buildingId: "opportunities",
    title: "AICTE student development schemes",
    provider: "All India Council for Technical Education",
    sourceUrl: "https://www.aicte-india.org/schemes/students-development-schemes",
    lastVerified: "2026-12-06T06:55:10Z",
    deadline: null,
    flags: ["Current intake status is not asserted in replay data"],
    affinity: ["Engineering", "Research", "B.Tech CE"],
    documents: ["Institution details", "Academic record", "Scheme-specific declarations"],
    criteria: ["AICTE-approved institution rules may apply", "Each scheme publishes separate conditions"],
    steps: ["Open the AICTE schemes page", "Choose a relevant student scheme", "Confirm the current intake status", "Use only the linked official instructions"],
  },
  {
    id: "vidyasaarathi",
    buildingId: "private",
    title: "Vidyasaarathi scholarship listings",
    provider: "Vidyasaarathi",
    sourceUrl: "https://www.vidyasaarathi.co.in/Vidyasaarathi/",
    lastVerified: "2026-12-06T06:55:10Z",
    deadline: null,
    flags: ["Third-party source; verify sponsor terms independently"],
    affinity: ["Engineering", "Maharashtra"],
    documents: ["Academic records", "Identity proof requested by the sponsor", "Income proof if listed"],
    criteria: ["Sponsor-specific eligibility applies", "Availability can change without notice"],
    steps: ["Open the source link", "Review the sponsor and scheme owner", "Confirm deadline and eligibility", "Do not share passwords, OTPs or Aadhaar numbers with Lookout"],
  },
];

export const cityPalette = {
  day: { sky: "#8ed3f4", fog: "#bfe5ec", ground: "#2e8f65", ambient: "#e7f6ff", sun: "#fff0bd", emissive: 0.22 },
  dusk: { sky: "#435879", fog: "#7a7181", ground: "#244f52", ambient: "#f7b38b", sun: "#ffb46d", emissive: 0.8 },
  night: { sky: "#061622", fog: "#102b36", ground: "#103b35", ambient: "#6a8db8", sun: "#73b7ff", emissive: 1.7 },
};