import { ShieldCheck } from "lucide-react";

export const SafetyNotice = () => (
  <aside className="safety-notice" data-testid="safety-notice">
    <ShieldCheck size={18} />
    <p data-testid="safety-notice-text">
      Lookout never logs in, never submits forms, and never asks for, enters or stores passwords, OTPs or Aadhaar numbers.
    </p>
  </aside>
);