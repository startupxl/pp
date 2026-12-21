import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, ChoiceCell, EmptyHint, Stat } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { DEFAULT_SKILLS, LEVELS, analyzeSkills, removeSkill } from "./skillMatrix/model";
import { num } from "../lib/num";

const COACH_ACTIONS = [{ type: "add_skill", label: "Add this skill", payload: '{"name": "the skill"}' }];
const OPTIONS = LEVELS.map((label, i) => ({ value: String(i), short: i === 0 ? "—" : String(i), long: `${i}: ${label}` }));
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const arr = (v) => (Array.isArray(v) ? v : []);
const defaults = (stored) => ({ ...stored, skills: arr(stored.skills).length ? stored.skills : DEFAULT_SKILLS });

export default function SkillMatrix() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const [member, setMember] = useState({ name: "", role: "" });
  const [skill, setSkill] = useState("");

  if (loading || notFound || !data) return <FramePlaceholder tool="skill_matrix" loading={loading} error={error} onRetry={reload} />;

  const skills = data.skills;
  const members = arr(data.members);
  const a = analyzeSkills(skills, members);
  const critical = a.gaps.filter((g) => g.tier === "Critical").map((g) => g.skill);
  const sk = (d) => (arr(d.skills).length ? d.skills : skills);
  const addSkill = (name) => {
    if (!name || skills.includes(name)) return false;
    update((d) => ({ ...d, skills: [...sk(d), name] }));
    return true;
  };
  const setLevel = (mi, name, level) =>
    update((d) => ({ ...d, members: arr(d.members).map((m, j) => (j === mi ? { ...m, levels: { ...(m.levels || {}), [name]: level } } : m)) }));

  function onAddMember(e) {
    e.preventDefault();
    if (!member.name.trim()) return;
    update((d) => ({ ...d, members: [...arr(d.members), { id: `sm${Date.now()}`, name: member.name.trim(), role: member.role.trim(), levels: {} }] }));
    setMember({ name: "", role: "" });
  }
  function onAddSkill(e) {
    e.preventDefault();
    if (addSkill(skill.trim())) setSkill("");
  }
  function applySuggestion(s) {
    if (s.action?.type !== "add_skill") return false;
    return addSkill(String(s.action.payload?.name || "").trim());
  }

  return (
    <FrameworkFrame tool="skill_matrix" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <AnswerCard
            label="Skill gaps"
            value={members.length ? String(a.gaps.length) : "—"}
            sub={
              !members.length
                ? "Add people to see where the team is thin."
                : a.gaps.length
                  ? `${critical.length ? `Critical: ${critical.join(", ")}. ` : ""}Team average below 2.5 of 4 in ${a.gaps.map((g) => g.skill).join(", ")}.`
                  : "No skill averages below 2.5 of 4."
            }
          />
          <Stat label="Team skill level" value={members.length ? `${a.velocity}%` : "—"} sub="average across skills, where 100% is everyone expert" />
          <Stat label="Only one person can do it" value={String(a.singlePoints.length)} sub={a.singlePoints.length ? a.singlePoints.join(", ") : "every Proficient skill has a backup"} />
        </div>

        <section aria-labelledby="sm-grid" className={`${card} min-w-0 p-4`}>
          <h2 id="sm-grid" className="text-[15px] font-semibold text-ink">Who knows what</h2>
          <p className="mt-0.5 mb-3 text-[13px] text-ink-3">0 none, 1 novice, 2 competent, 3 proficient, 4 expert.</p>
          {members.length === 0 ? (
            <EmptyHint example="Priya Shah, product lead">Add the people on the team, then set each person's level in each skill.</EmptyHint>
          ) : (
            <div className="relative -mx-4 overflow-x-auto px-4">
              <table className="w-full min-w-[480px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-ink-3">
                    <th scope="col" className="py-2 pr-3 font-medium">Person</th>
                    {skills.map((name, si) => (
                      <th key={`${name}-${si}`} scope="col" className="px-1 py-2 text-center font-medium">
                        <span className="inline-flex items-center gap-0.5 text-ink">
                          {name}
                          <button type="button" aria-label={`Remove the ${name} skill`} onClick={() => update((d) => ({ ...d, ...removeSkill(sk(d), arr(d.members), si) }))} className="text-ink-3 hover:text-flag">
                            <Icon name="close" className="text-[14px]" />
                          </button>
                        </span>
                      </th>
                    ))}
                    <th scope="col"><span className="sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m, mi) => (
                    <tr key={m.id ?? mi} className="border-b border-line last:border-0">
                      <th scope="row" className="py-2 pr-3 text-left font-medium">
                        <span className="block text-ink">{m.name}</span>
                        {m.role && <span className="block text-xs font-normal text-ink-3">{m.role}</span>}
                      </th>
                      {skills.map((name, si) => (
                        <td key={`${name}-${si}`} className="px-1 py-2 text-center">
                          <ChoiceCell label={`${m.name}'s ${name} level`} value={String(num(m.levels?.[name]))} options={OPTIONS} onChange={(v) => setLevel(mi, name, Number(v))} />
                        </td>
                      ))}
                      <td className="py-2 pl-1">
                        <button type="button" aria-label={`Remove ${m.name || `person ${mi + 1}`}`} onClick={() => update((d) => ({ ...d, members: arr(d.members).filter((_, j) => j !== mi) }))} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                          <Icon name="close" className="text-[17px]" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {members.length === 0 && (
            <ul aria-label="Skills" className="mt-3 flex flex-wrap gap-1.5">
              {skills.map((name, si) => (
                <li key={`${name}-${si}`} className="rounded-full bg-bg-soft px-2.5 py-0.5 text-xs text-ink-2">{name}</li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex flex-col gap-2 md:flex-row">
            <form aria-label="Add a person" onSubmit={onAddMember} className="flex flex-[2_1_0] flex-wrap gap-2">
              <input aria-label="Person's name" placeholder="Name" value={member.name} onChange={(e) => setMember((v) => ({ ...v, name: e.target.value }))} className={`${field} flex-[2_1_140px]`} />
              <input aria-label="Person's role" placeholder="Role (optional)" value={member.role} onChange={(e) => setMember((v) => ({ ...v, role: e.target.value }))} className={`${field} flex-[1_1_110px]`} />
              <button type="submit" className={btnPrimary}>Add person</button>
            </form>
            <form aria-label="Add a skill" onSubmit={onAddSkill} className="flex flex-[1_1_0] flex-wrap gap-2">
              <input aria-label="New skill" placeholder="A skill, e.g. SQL" value={skill} onChange={(e) => setSkill(e.target.value)} className={`${field} flex-[1_1_120px]`} />
              <button type="submit" className={btnPrimary}>Add skill</button>
            </form>
          </div>
        </section>
      </div>
    </FrameworkFrame>
  );
}
