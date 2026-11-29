// Seed data for the CA Final OS tracker.
// Chapter names are pulled from the user's own Study.xlsx (FR, AFM, DT, IDT),
// plus the standard ICAI New Scheme chapter structure for Audit (which had
// no chapter rows in the sheet) and the case-study modules ICAI uses for IBS
// (Paper 6 has no fixed chapters — it integrates the other 5 papers).
// Everything here is fully editable in the app: rename, retarget, add, delete.

let _id = 1;
const nextId = () => `c${_id++}`;

// hours -> a sane default lecture count (~1.5 hrs/lecture), min 1, max 14
const lecturesFromHours = (hrs) => {
  if (!hrs) return 3;
  return Math.max(1, Math.min(14, Math.round(hrs / 1.5)));
};

const makeChapter = (name, totalLectures = 3) => ({
  id: nextId(),
  name,
  totalLectures,
  lecturesWatched: 0,
  sm: false,
  facultyNotes: false,
  qb: false,
  r1: false,
  r2: false,
  r3: false,
  t1: { done: false, marks: null, maxMarks: 25, date: null },
  t2: { done: false, marks: null, maxMarks: 25, date: null },
  notes: '',
  hwTotal: 0,
  hwDone: 0,
});

const FR_RAW = [
  ['Ind AS 16 – Property, Plant and Equipment', 4],
  ['Ind AS 38 – Intangible Assets', 4],
  ['Ind AS 40 – Investment Property', 4],
  ['Ind AS 41 – Agriculture', 4],
  ['Ind AS 36 – Impairment of Assets', 6],
  ['Ind AS 105 – Non-current Assets Held for Sale & Discontinued Operations', 6],
  ['Financial Instruments (Ind AS 109, 32 & 107)', 19],
  ['Consolidated Financial Statements', 25],
  ['Ind AS 103 – Business Combinations', 25],
  ['Ind AS 116 – Leases', 25],
  ['Ind AS 102 – Share Based Payment', 9.02],
  ['Ind AS 115 – Revenue from Contracts with Customers', 21.08],
  ['Ind AS 33 – Earnings per Share', 11.83],
  ['Ind AS 12 – Income Taxes', 10],
  ['Ind AS 19 – Employee Benefits', 7.5],
  ['Ind AS 21 – Effects of Changes in Foreign Exchange Rates', 7.77],
  ['Ind AS 7 – Statement of Cash Flows', 6.67],
  ['Ind AS 37 – Provisions, Contingent Liabilities & Contingent Assets', 5.27],
  ['Ind AS 23 – Borrowing Costs', 6.25],
  ['Ind AS 108 – Operating Segments', 3.27],
  ['Ind AS 8 – Accounting Policies, Changes in Estimates & Errors', 4.23],
  ['Ind AS 113 – Fair Value Measurement', 3.97],
  ['Ind AS 10 – Events after the Reporting Period', 2.72],
  ['Ind AS 20 – Government Grants & Government Assistance', 4.35],
  ['Ind AS 24 – Related Party Disclosures', 3.33],
  ['Ind AS 34 – Interim Financial Reporting', 3.18],
  ['Ind AS 101 – First-time Adoption of Ind AS', 6.8],
  ['Ind AS 2 – Inventories', 4.82],
  ['Analysis of Financial Statements', 4.23],
  ['Ind AS 1 – Presentation of Financial Statements', 3.7],
  ['Conceptual Framework for Financial Reporting under Ind AS', 1.43],
  ['Accounting & Technology', 2.53],
  ['Professional & Ethical Duty of a Chartered Accountant', 2.05],
];

const AFM_RAW = [
  ['Share Valuation', 20.28],
  ['Mergers, Acquisitions & Corporate Restructuring', 17.28],
  ['Business Valuation', 17.15],
  ['Bond Valuation', 20.58],
  ['Portfolio Management', 27.7],
  ['Mutual Funds', 8.5],
  ['Foreign Exchange Exposure & Risk Management', 35.35],
  ['Advanced Capital Budgeting', 15.27],
  ['Derivatives – Options', 19.07],
  ['Derivatives – Futures', 12.12],
  ['Interest Rate Risk Management & Swaps', 10.28],
  ['Security Analysis', 2],
  ['Risk Management', 2.17],
  ['Securitisation', 1.77],
];

const DT_RAW = [
  'PGBP (Profits & Gains of Business or Profession)',
  'Assessment Procedure (incl. GAAR)',
  'Capital Gains',
  'TDS & TCS',
  'Non-Resident Taxation (incl. Penalties / Case Laws)',
  'Transfer Pricing',
  'Appeals, Misc. Provisions & BEPS',
  'Taxation of Trusts',
  'Basic Concepts',
  'Deductions (Ch. VI-A), MAT & Clubbing',
  'Income from Other Sources',
  'MAT (Minimum Alternate Tax)',
  'Taxation of Dividend',
  'MTC, Tax Treaties & Latest Developments',
  'DTAA (Double Taxation Avoidance Agreement)',
  'AOP, BOI & ICDS',
  'Tax Audit, Tonnage Taxation & BOAR',
  'Investment Fund & Securitisation Trust',
  'Alternate Tax Regime',
  'Black Money',
  'VDA & Exempt Income',
  'Set-off & Carry Forward of Losses',
  'Taxation of Firm & AMT',
  'Business Trust',
];

const IDT_RAW = [
  'Basic Concepts of GST',
  'Supply under GST',
  'Levy and Collection under CGST',
  'Levy and Collection under IGST',
  'Exemptions under GST',
  'Time of Supply',
  'Place of Supply',
  'Value of Supply',
  'Input Tax Credit',
  'Composition Scheme',
  'Invoice, Debit and Credit Notes',
  'Registration',
  'Payment Process under GST',
  'Returns under GST',
  'Accounts and Records; E-way Bill',
  'Refunds under GST',
  'Assessment & Audit under GST',
  'Search, Seizure, Offences and Penalties',
  'Demand & Recovery under GST',
  'Appeals & Revision',
  'Advance Ruling',
  'Ethics and Other Provisions',
  'Taxable Event under Customs',
  'Exemptions under Customs',
  'Classification of Goods & Types of Customs Duty',
  'Valuation under Customs',
  'Procedures under Customs',
  'Baggage Provisions',
  'Stores under Customs',
  'Warehousing under Customs',
  'Refunds under Customs',
  'Foreign Trade Policy',
];

// Audit had no chapter rows in the sheet — seeded with the standard ICAI
// New Scheme "Advanced Auditing, Assurance & Professional Ethics" structure.
const AUDIT_RAW = [
  'Quality Control',
  'General Auditing Principles & Auditor Responsibilities',
  'Audit Planning, Strategy & Execution',
  'Materiality, Risk Assessment & Internal Control',
  'Audit Evidence',
  'Completion and Review',
  'Reporting',
  'Specialised Areas (Group Audits, Special Purpose Frameworks)',
  'Audit Related Services (Review, Other Assurance, Related Services)',
  'Audit of Banks',
  'Audit of Public Sector Undertakings',
  'Internal Audit',
  'Due Diligence, Investigation & Forensic Accounting',
  'Professional Ethics',
];

// IBS (Paper 6) is an open-book, multidisciplinary case-study paper with no
// fixed chapters of its own — it integrates FR/AFM/Audit/DT/IDT/Law. Seeded
// as practice modules; rename freely to match how you're tackling it.
const IBS_RAW = [
  'Case Studies – FR Integration',
  'Case Studies – AFM Integration',
  'Case Studies – Audit Integration',
  'Case Studies – Direct Tax Integration',
  'Case Studies – Indirect Tax Integration',
  'Case Studies – Law / SCMPE Integration',
  'ICAI Released Case Studies (Practice)',
  'Mock Case Study Drills (Timed, Open-book)',
];

const buildChapters = (raw) =>
  raw.map((item) => {
    if (Array.isArray(item)) {
      const [name, hrs] = item;
      return makeChapter(name, lecturesFromHours(hrs));
    }
    return makeChapter(item, 3);
  });

export const defaultSubjects = [
  {
    id: 'fr',
    name: 'Financial Reporting',
    shortName: 'FR',
    color: '#F43F5E',
    targetDate: '2026-09-10',
    chapters: buildChapters(FR_RAW),
    notes: '',
  },
  {
    id: 'afm',
    name: 'Advanced Financial Management',
    shortName: 'AFM',
    color: '#8B5CF6',
    targetDate: '2026-09-10',
    chapters: buildChapters(AFM_RAW),
    notes: '',
  },
  {
    id: 'audit',
    name: 'Advanced Auditing, Assurance & Professional Ethics',
    shortName: 'Audit',
    color: '#14B8A6',
    targetDate: '2026-09-20',
    chapters: buildChapters(AUDIT_RAW),
    notes: '',
  },
  {
    id: 'dt',
    name: 'Direct Tax Laws & International Taxation',
    shortName: 'DT',
    color: '#F59E0B',
    targetDate: '2026-09-20',
    chapters: buildChapters(DT_RAW),
    notes: '',
  },
  {
    id: 'idt',
    name: 'Indirect Tax Laws',
    shortName: 'IDT',
    color: '#22C55E',
    targetDate: '2026-09-25',
    chapters: buildChapters(IDT_RAW),
    notes: '',
  },
  {
    id: 'ibs',
    name: 'Integrated Business Solutions',
    shortName: 'IBS',
    color: '#EC4899',
    targetDate: '2026-10-15',
    chapters: buildChapters(IBS_RAW),
    notes: '',
  },
];

export const defaultSettings = {
  examStartDate: '2026-11-01',
  lecturesDeadline: '2026-07-31',
  lecturesBufferEnd: '2026-08-07',
  studentName: 'CA Final Aspirant',
  attempt: 'Nov 2026',
};

export const defaultStopwatch = {
  active: false,
  running: false,
  subjectId: null,
  chapterId: null,
  startedAt: null, // ms timestamp of the current running segment's start, or null if paused
  accumulatedMs: 0, // ms banked from segments before the current one
  segments: [], // [{ start, end }] completed segments (ms timestamps), for hour-of-day heatmaps
};

export const emptyState = {
  subjects: defaultSubjects,
  settings: defaultSettings,
  studyLog: [], // { id, date, subjectId, chapterId?, hours, notes, source? }
  dailyTasks: [], // { id, date, startTime, endTime, subjectId, chapterId, title, completed }
  weeklyTargets: [], // { id, weekStart, subjectId, targetHours, note }
  monthlyTargets: [], // { id, month (YYYY-MM), subjectId, targetChapters, note }
  mockTests: [], // { id, date, name, subjectId, marks, maxMarks, notes }
  burndownHistory: [], // { date, remainingChapters }
  stopwatch: defaultStopwatch,
};
