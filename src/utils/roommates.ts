import { RoommateProfile, UserProfile } from '../types/models';

export interface CompatibilityResult {
  score: number;
  sharedTags: string[];
  breakdown: { label: string; score: number }[];
}

export function computeRoommateCompatibility(
  self: UserProfile,
  candidate: RoommateProfile,
): CompatibilityResult {
  const selfBudget = self.monthlyBudget || 45000;
  const budgetDiffRatio = Math.abs(selfBudget - candidate.monthlyBudget) / Math.max(selfBudget, candidate.monthlyBudget, 1);
  const budgetScore = Math.max(0, Math.round((1 - budgetDiffRatio * 1.4) * 100));

  const campusScore = self.universityId === candidate.universityId ? 100 : 35;

  const sleepScore = !self.sleepSchedule
    ? 65
    : self.sleepSchedule === candidate.sleepSchedule
      ? 100
      : self.sleepSchedule === 'Balanced' || candidate.sleepSchedule === 'Balanced'
        ? 70
        : 30;

  const cleanScore = !self.cleanliness
    ? 65
    : self.cleanliness === candidate.cleanliness
      ? 100
      : self.cleanliness === 'Tidy' || candidate.cleanliness === 'Tidy'
        ? 72
        : 35;

  const studyScore = !self.studyPreference
    ? 65
    : self.studyPreference === candidate.studyPreference
      ? 100
      : self.studyPreference === 'Flexible' || candidate.studyPreference === 'Flexible'
        ? 75
        : 40;

  const selfTags = self.lifestyleTags || [];
  const sharedTags = candidate.lifestyleTags.filter((tag) => selfTags.includes(tag));
  const tagUnion = new Set([...selfTags, ...candidate.lifestyleTags]).size;
  const lifestyleScore =
    tagUnion === 0 ? 60 : Math.round((sharedTags.length / Math.max(Math.min(selfTags.length, candidate.lifestyleTags.length), 1)) * 100);

  const weighted =
    campusScore * 0.22 +
    budgetScore * 0.26 +
    sleepScore * 0.14 +
    cleanScore * 0.14 +
    studyScore * 0.1 +
    Math.min(100, lifestyleScore) * 0.14;

  return {
    score: Math.max(0, Math.min(100, Math.round(weighted))),
    sharedTags,
    breakdown: [
      { label: 'Budget', score: budgetScore },
      { label: 'Campus', score: campusScore },
      { label: 'Sleep', score: sleepScore },
      { label: 'Cleanliness', score: cleanScore },
      { label: 'Study Style', score: studyScore },
      { label: 'Lifestyle', score: Math.min(100, lifestyleScore) },
    ],
  };
}
