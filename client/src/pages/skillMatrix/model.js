import { num } from "../../lib/num";

// The skill matrix's rules, unchanged from the original page.
export const DEFAULT_SKILLS = ["Coding", "Design", "Strategy", "Ops", "Growth", "Data"];
export const LEVELS = ["None", "Novice", "Competent", "Proficient", "Expert"];

export function analyzeSkills(skills, members) {
  const ss = Array.isArray(skills) ? skills : [];
  const ms = Array.isArray(members) ? members : [];
  if (ss.length === 0 || ms.length === 0) return { velocity: 0, gaps: [], singlePoints: [], perSkillAvg: [] };
  const perSkillAvg = ss.map((skill) => ({ skill, avg: ms.reduce((s, m) => s + num(m.levels?.[skill]), 0) / ms.length }));
  const velocity = Math.round((perSkillAvg.reduce((s, x) => s + x.avg, 0) / (perSkillAvg.length * 4)) * 100);
  const gaps = perSkillAvg
    .filter((x) => x.avg < 2.5)
    .map((x) => ({ ...x, tier: x.avg < 2 ? "Critical" : "Moderate" }))
    .sort((a, b) => a.avg - b.avg);
  const singlePoints = ss.filter((skill) => ms.filter((m) => num(m.levels?.[skill]) >= 3).length === 1);
  return { velocity, gaps, singlePoints, perSkillAvg };
}

/** Remove the skill at `index` from the list and from every member's levels. */
export function removeSkill(skills, members, index) {
  const name = skills[index];
  return {
    skills: skills.filter((_, i) => i !== index),
    members: members.map((m) => {
      if (skills.indexOf(name) !== skills.lastIndexOf(name)) return m; // the same name is still listed
      const { [name]: _drop, ...rest } = m.levels || {};
      return { ...m, levels: rest };
    }),
  };
}
