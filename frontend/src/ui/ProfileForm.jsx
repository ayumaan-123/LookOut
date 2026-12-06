import { useState } from 'react';
import { EMPTY_PROFILE } from '../profile.js';

const STATES = ['Maharashtra', 'Andhra Pradesh', 'Bihar', 'Delhi', 'Gujarat', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'West Bengal'];
const CATEGORIES = ['General', 'OBC', 'SC', 'ST', 'EWS', 'Minority'];
const DOCUMENTS = [
  ['incomeCertificate', 'Income Certificate'],
  ['casteValidity', 'Caste Certificate / Validity'],
  ['domicile', 'Domicile Certificate'],
  ['bonafide', 'Bonafide Certificate'],
  ['marksheets', 'Previous Marksheets'],
  ['bankPassbook', 'Bank Passbook'],
];

export function ProfileForm({ value, onSave, onClose }) {
  const [profile, setProfile] = useState(value ? { ...EMPTY_PROFILE, ...value, documents: { ...EMPTY_PROFILE.documents, ...value.documents } } : EMPTY_PROFILE);
  const set = (key) => (event) => setProfile((current) => ({ ...current, [key]: event.target.value }));
  const toggle = (key) => (event) => setProfile((current) => ({ ...current, [key]: event.target.checked }));
  const toggleDocument = (key) => (event) => setProfile((current) => ({ ...current, documents: { ...current.documents, [key]: event.target.checked } }));
  const submit = (event) => {
    event.preventDefault();
    onSave(profile);
  };

  return (
    <aside className="pform pform--profile" role="dialog" aria-label="Student Scholarship Profile">
      <header className="sys__head">
        <div><p className="kit__eyebrow">Saved on this device</p><h2>Student Scholarship Profile</h2></div>
        <button type="button" className="card__close" onClick={onClose} aria-label="Close">×</button>
      </header>
      <p className="pform__warn">Reusable for future runs and draft packets. Your full name stays only on this device and is never sent to the backend.</p>
      <form onSubmit={submit}>
        <div className="pform__grid">
          <label>Full Name <input value={profile.fullName} onChange={set('fullName')} autoComplete="name" maxLength={120} placeholder="Kept on this device only" /></label>
          <label>College / University <input value={profile.institution} onChange={set('institution')} maxLength={140} /></label>
          <label>Course <input value={profile.course} onChange={set('course')} maxLength={80} /></label>
          <label>Branch <input value={profile.branch} onChange={set('branch')} maxLength={80} /></label>
          <label>Year of Study <select value={profile.year} onChange={set('year')}>{['1', '2', '3', '4', '5'].map((year) => <option key={year} value={year}>Year {year}</option>)}</select></label>
          <label>State <select value={profile.state} onChange={set('state')}>{STATES.map((state) => <option key={state}>{state}</option>)}</select></label>
          <label>Domicile Status <input value={profile.domicileStatus} onChange={set('domicileStatus')} maxLength={80} placeholder="e.g. Maharashtra domicile" /></label>
          <label>Category <select value={profile.category} onChange={set('category')}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
          <label>Annual Family Income Bracket <select value={profile.incomeBand} onChange={set('incomeBand')}><option value="">Not provided</option><option>Below ₹1 lakh</option><option>₹1–2.5 lakh</option><option>₹2.5–5 lakh</option><option>₹5–8 lakh</option><option>Above ₹8 lakh</option></select></label>
          <label>Academic Percentage / CGPA <input value={profile.academicScore} onChange={set('academicScore')} maxLength={32} placeholder="e.g. 82% or 8.4 CGPA" /></label>
        </div>
        <fieldset className="pform__flags"><legend>Student flags</legend>
          <label><input type="checkbox" checked={profile.disability} onChange={toggle('disability')} /> Person with disability</label>
          <label><input type="checkbox" checked={profile.firstGen} onChange={toggle('firstGen')} /> First-generation learner</label>
        </fieldset>
        <fieldset className="pform__docs"><legend>Documents currently available</legend>
          {DOCUMENTS.map(([key, label]) => <label key={key}><input type="checkbox" checked={profile.documents[key]} onChange={toggleDocument(key)} /> {label}</label>)}
        </fieldset>
        <p className="sys__muted">Lookout never asks for or stores passwords, OTPs, Aadhaar numbers, portal credentials, or bank account numbers.</p>
        <div className="hist__bar">
          <button type="submit" className="btn btn--primary">Save reusable profile</button>
          <button type="button" className="btn" onClick={() => setProfile(EMPTY_PROFILE)}>Reset non-sensitive fields</button>
        </div>
      </form>
    </aside>
  );
}