import { useEffect, useState } from "react";
import { defaultProfile } from "@/data/mockRun";

const STORAGE_KEY = "lookout.student-profile";

export const useLocalProfile = () => {
  const [profile, setProfile] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved ? { ...defaultProfile, ...JSON.parse(saved) } : defaultProfile;
    } catch {
      return defaultProfile;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // The app remains functional when private browsing blocks local storage.
    }
  }, [profile]);

  return [profile, setProfile];
};