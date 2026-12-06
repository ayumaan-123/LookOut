export const rankOpportunities = (items, profile) =>
  items
    .map((item) => {
      const profileSignals = [profile.course, profile.state, profile.income, ...profile.interests];
      const matches = item.affinity.filter((signal) => profileSignals.includes(signal)).length;
      return { ...item, localScore: Math.min(96, 48 + matches * 14) };
    })
    .sort((a, b) => b.localScore - a.localScore);

export const profileSummary = (profile) =>
  `${profile.course}, ${profile.year} · ${profile.state}`;