import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const fields = [
  { key: "course", label: "Course", options: ["B.Tech CE", "B.Tech IT", "B.Sc", "Diploma", "Other"] },
  { key: "year", label: "Year", options: ["1st Year", "2nd Year", "3rd Year", "4th Year", "Postgraduate"] },
  { key: "state", label: "State", options: ["Maharashtra", "Karnataka", "Gujarat", "Delhi", "Other"] },
  { key: "category", label: "Category", options: ["Open", "OBC", "SC", "ST", "EWS", "Prefer not to say"] },
  { key: "income", label: "Income bracket", options: ["Below ₹1L", "₹1L–₹2.5L", "₹2.5L–₹5L", "Above ₹5L", "Prefer not to say"] },
];
const interestOptions = ["Engineering", "Research", "Internships", "Public service"];

export const ProfileModal = ({ open, setOpen, profile, setProfile }) => {
  const toggleInterest = (interest) => {
    const exists = profile.interests.includes(interest);
    setProfile({ ...profile, interests: exists ? profile.interests.filter((item) => item !== interest) : [...profile.interests, interest] });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="profile-modal" closeTestId="profile-modal-close-button" data-testid="profile-modal">
        <DialogHeader>
          <p className="eyebrow">Stored on this browser only</p>
          <DialogTitle data-testid="profile-modal-title">Your discovery profile</DialogTitle>
          <DialogDescription data-testid="profile-modal-description">These non-sensitive fields update local ranking immediately.</DialogDescription>
        </DialogHeader>
        <div className="profile-form">
          {fields.map((field) => (
            <label key={field.key} htmlFor={`profile-${field.key}`}>
              <span>{field.label}</span>
              <select id={`profile-${field.key}`} value={profile[field.key]} data-testid={`profile-${field.key}-select`} onChange={(event) => setProfile({ ...profile, [field.key]: event.target.value })}>
                {field.options.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
          ))}
          <fieldset>
            <legend>Interests</legend>
            <div className="interest-grid">
              {interestOptions.map((interest) => (
                <button key={interest} type="button" className={profile.interests.includes(interest) ? "is-active" : ""} data-testid={`profile-interest-${interest.toLowerCase().replaceAll(" ", "-")}-button`} onClick={() => toggleInterest(interest)}>
                  {interest}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="privacy-boundary" data-testid="profile-privacy-boundary">No password, OTP or Aadhaar fields are collected.</div>
        <button type="button" className="primary-button profile-done" data-testid="profile-done-button" onClick={() => setOpen(false)}>Done</button>
      </DialogContent>
    </Dialog>
  );
};