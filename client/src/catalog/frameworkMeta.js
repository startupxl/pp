import { FRAMEWORK_GUIDES } from "../frameworkGuides.js";
export { GOALS, GOAL_BY_KEY } from "./goals.js";

export const GLYPH_KINDS = ["tree", "matrix", "canvas", "chart", "list", "table", "timeline", "cycle", "funnel", "pyramid", "radar"];

// tool -> [goal, glyph, keywords]. Goal is what the person wants to get done;
// glyph is the shape of what they fill in; keywords feed the Home matcher.
const T = {
  // Find the root of a problem
  issue_tree: ["root-cause", "tree", "why dropped down fell decline problem cause root break split diagnose churn sign-ups signups conversion"],
  five_whys: ["root-cause", "list", "why cause root problem keeps happening dropped incident failure broke recurring"],
  mece: ["root-cause", "matrix", "overlap gaps categories structure split options complete"],
  logic_tree: ["root-cause", "tree", "options solutions break down how might we problem"],
  first_principles: ["root-cause", "pyramid", "assumptions rethink fundamentals cost from scratch challenge"],
  cynefin_framework: ["root-cause", "matrix", "complex chaos uncertain situation unclear approach"],
  systems_thinking: ["root-cause", "cycle", "loop feedback side effects keeps happening vicious cycle system"],
  hypothesis: ["root-cause", "list", "hypothesis test experiment assumption prove validate"],

  // Make a case people say yes to
  pyramid: ["make-a-case", "pyramid", "argument recommendation memo report structure executive message"],
  scqa: ["make-a-case", "list", "story pitch situation complication question answer presentation"],
  hero_journey: ["make-a-case", "timeline", "story narrative founder brand keynote vision"],
  star_framework: ["make-a-case", "list", "interview example achievement answer behavioural story"],
  prep_framework: ["make-a-case", "list", "point reason example speak meeting answer opinion"],
  bluf_workshop: ["make-a-case", "list", "email update bottom line short busy executive summary"],
  tell_show_tell: ["make-a-case", "list", "presentation talk teach demo explain"],
  communication_audit: ["make-a-case", "table", "communication channels messages meetings clarity audit"],
  decision_sir: ["make-a-case", "list", "decision executive recommendation approve board sign-off"],

  // Plan the money
  burn_rate: ["money", "chart", "cash runway burn last months money spend raise fundraise survive"],
  unit_economics: ["money", "table", "cac ltv margin payback profit per customer unit"],
  cash_flow_projection: ["money", "chart", "cash flow forecast inflow outflow months bank"],
  pl_forecasting: ["money", "table", "profit loss revenue expenses forecast budget p&l"],
  equity_management: ["money", "table", "equity cap table shares dilution founders investors options"],
  investor_relations: ["money", "list", "investors update fundraise board report"],
  pricing_packaging: ["money", "table", "price prices pricing raise charge plans tiers packaging discount"],

  // Decide where to compete
  swot: ["compete", "matrix", "strengths weaknesses opportunities threats position strategy"],
  porter_five_forces: ["compete", "radar", "industry competition suppliers buyers substitutes entrants attractive"],
  porter: ["compete", "matrix", "cost leadership differentiation focus niche strategy"],
  ge_mckinsey: ["compete", "matrix", "portfolio business units invest divest attractiveness"],
  three_horizons: ["compete", "timeline", "growth future innovation core emerging horizons"],
  strategic_cascade: ["compete", "pyramid", "where to play how to win strategy choices aspiration"],
  core_competency: ["compete", "radar", "strengths capabilities core competence advantage"],
  vrio: ["compete", "table", "advantage resources rare imitate sustainable"],
  lean_canvas: ["compete", "canvas", "business model startup idea canvas validate new venture"],
  competitive_benchmarking: ["compete", "table", "competitors compare benchmark rivals features"],
  market_gap: ["compete", "chart", "market gap different differentiate stand apart rivals crowded positioning uncontested compete alternatives"],
  gtm_strategy: ["compete", "list", "launch go to market channels positioning gtm"],
  innovation_sandbox: ["compete", "canvas", "ideas innovation experiment new product bets"],
  mckinsey_7s: ["compete", "radar", "organisation alignment structure culture change"],

  // Decide what comes first
  eisenhower_matrix: ["prioritise", "matrix", "urgent important overwhelmed tasks priorities time"],
  okr: ["prioritise", "list", "goals objectives key results quarter targets focus"],
  ice_scoring: ["prioritise", "table", "score ideas impact confidence ease rank backlog"],
  moscow_prioritization: ["prioritise", "list", "must should could scope requirements release"],
  product_roadmap: ["prioritise", "timeline", "roadmap features plan quarter release"],
  sprint_planning: ["prioritise", "list", "sprint backlog stories estimate two weeks"],
  critical_path: ["prioritise", "timeline", "deadline schedule dependencies delay project late"],
  project_charter: ["prioritise", "list", "project scope kickoff goals charter stakeholders"],
  project_workspace: ["prioritise", "list", "project tasks track plan"],
  initiative_workshop: ["prioritise", "table", "initiatives projects portfolio choose invest"],
  risk_assessment: ["prioritise", "matrix", "risk likelihood impact mitigate threats"],
  balanced_scorecard: ["prioritise", "radar", "metrics kpis scorecard measure performance"],
  compliance_hub: ["prioritise", "list", "legal compliance regulation policy deadline obligations"],

  // Lead and grow a team
  raci: ["team", "table", "roles responsible accountable ownership who does what"],
  retrospective: ["team", "list", "retro went well improve lessons team"],
  capacity_planning: ["team", "table", "capacity workload headcount resources hours"],
  team_capacity_heatmap: ["team", "table", "workload overloaded burnout capacity team"],
  skill_matrix: ["team", "table", "skills gaps training team competencies"],
  three_sixty_feedback: ["team", "radar", "feedback 360 peers manager review"],
  performance_review: ["team", "list", "performance review appraisal goals feedback employee"],
  onboarding_roadmap: ["team", "timeline", "onboarding new hire first 90 days employee"],
  hiring_scorecard: ["team", "table", "hiring interview candidate scorecard role recruit"],
  recruitment_funnel: ["team", "funnel", "recruiting hiring pipeline candidates applicants"],
  stakeholder_mapping: ["team", "matrix", "stakeholders influence interest buy-in politics"],

  // Customers and market
  empathy_map: ["customers", "canvas", "customer feelings thinks says does empathy"],
  jtbd_workshop: ["customers", "list", "jobs to be done why customers buy hire switch"],
  offer_fit: ["customers", "table", "offer fit needs value proposition message product problems why customers buy proof"],
  customer_journey: ["customers", "timeline", "journey touchpoints experience steps customer"],
  user_persona: ["customers", "canvas", "persona target audience ideal customer user"],
  market_sizing: ["customers", "funnel", "market size tam sam som how big opportunity"],
  content_calendar: ["customers", "timeline", "content calendar posts blog marketing schedule"],
  social_media_strategy: ["customers", "list", "social media instagram linkedin audience followers"],
  customer_health_scorecard: ["customers", "table", "churn retention health customer success at risk"],
  lead_management: ["customers", "table", "leads prospects follow up sales qualify"],
  sales_pipeline: ["customers", "funnel", "sales pipeline deals stages close revenue"],
  product_analytics: ["customers", "chart", "analytics usage activation retention funnel metrics product"],
};

export const FRAMEWORK_META = Object.fromEntries(
  Object.entries(T).map(([tool, [goal, glyph, words]]) => [tool, { goal, glyph, keywords: words.split(" ") }])
);

const FALLBACK = { goal: "compete", glyph: "canvas", keywords: [] };

/** Goal, glyph and keywords from the table, plus minutes and level from the framework record. */
export function metaFor(framework) {
  const base = FRAMEWORK_META[framework?.tool] || FALLBACK;
  const minutes = parseInt(String(framework?.readTime ?? ""), 10);
  return {
    ...base,
    minutes: Number.isFinite(minutes) ? minutes : null,
    level: framework?.complexity || "Beginner",
  };
}

/** One line on when to reach for a framework. */
export function whenToUse(framework) {
  return FRAMEWORK_GUIDES[framework?.tool]?.whenToUse || framework?.description || "";
}
