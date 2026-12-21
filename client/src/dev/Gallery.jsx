// Dev-only: renders redesigned screens with sample data and no sign-in, so
// they can be checked and screenshotted locally. Not included in production builds.
//   /dev/gallery/home/full   /dev/gallery/burn_rate/sparse?plan=pro
//   /dev/gallery/ice_scoring/new shows a document just created from the Library
//   /dev/gallery/burn_rate/error can't load; /dev/gallery/burn_rate/text has its numbers stored as text ("25k")
import { useMemo } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { resetPlanCache } from "../hooks/usePlan";
import { frameworks } from "../../../server/seed.js";
import { FIXTURES, SAMPLE_WORK } from "../fixtures";
import { TOOL_CONFIG } from "../startTool";
import Home from "../pages/Home";
import Library from "../pages/Library";
import MyWork from "../pages/MyWork";
import IssueTree from "../pages/IssueTree";
import BurnRate from "../pages/BurnRate";
import LeanCanvas from "../pages/LeanCanvas";
import PerformanceReview from "../pages/PerformanceReview";
import ProductAnalytics from "../pages/ProductAnalytics";
import SocialMediaStrategy from "../pages/SocialMediaStrategy";
import ContentCalendar from "../pages/ContentCalendar";
import LeadManagement from "../pages/LeadManagement";
import SalesPipeline from "../pages/SalesPipeline";
import MoscowPrioritization from "../pages/MoscowPrioritization";
import IceScoring from "../pages/IceScoring";
import OfferFit from "../pages/OfferFit";
import MarketGap from "../pages/MarketGap";
import RecruitmentFunnel from "../pages/RecruitmentFunnel";
import HiringScorecard from "../pages/HiringScorecard";
import OnboardingRoadmap from "../pages/OnboardingRoadmap";
import ComplianceHub from "../pages/ComplianceHub";
import TeamCapacityHeatmap from "../pages/TeamCapacityHeatmap";
import CustomerHealthScorecard from "../pages/CustomerHealthScorecard";
import UserPersona from "../pages/UserPersona";
import CustomerJourney from "../pages/CustomerJourney";
import JtbdWorkshop from "../pages/JtbdWorkshop";
import EmpathyMap from "../pages/EmpathyMap";
import InvestorRelations from "../pages/InvestorRelations";
import EquityManagement from "../pages/EquityManagement";
import PlForecasting from "../pages/PlForecasting";
import CashFlowProjection from "../pages/CashFlowProjection";
import TellShowTell from "../pages/TellShowTell";
import CommunicationAudit from "../pages/CommunicationAudit";
import LogicTree from "../pages/LogicTree";
import Mece from "../pages/Mece";
import BlufWorkshop from "../pages/BlufWorkshop";
import Pyramid from "../pages/Pyramid";
import CynefinFramework from "../pages/CynefinFramework";
import FiveWhys from "../pages/FiveWhys";
import HeroJourney from "../pages/HeroJourney";
import Scqa from "../pages/Scqa";
import PrepFramework from "../pages/PrepFramework";
import StarFramework from "../pages/StarFramework";
import ThreeSixtyFeedback from "../pages/ThreeSixtyFeedback";
import CapacityPlanning from "../pages/CapacityPlanning";
import ProjectWorkspace from "../pages/ProjectWorkspace";
import CriticalPath from "../pages/CriticalPath";
import SprintPlanning from "../pages/SprintPlanning";
import Retrospective from "../pages/Retrospective";
import SkillMatrix from "../pages/SkillMatrix";
import Raci from "../pages/Raci";
import ProjectCharter from "../pages/ProjectCharter";
import ProductRoadmap from "../pages/ProductRoadmap";
import Okr from "../pages/Okr";
import EisenhowerMatrix from "../pages/EisenhowerMatrix";
import InnovationSandbox from "../pages/InnovationSandbox";
import SystemsThinking from "../pages/SystemsThinking";
import SirWorkshop from "../pages/SirWorkshop";
import Mckinsey7s from "../pages/Mckinsey7s";
import BalancedScorecard from "../pages/BalancedScorecard";
import GtmStrategy from "../pages/GtmStrategy";
import FirstPrinciples from "../pages/FirstPrinciples";
import Hypothesis from "../pages/Hypothesis";
import InitiativeWorkshop from "../pages/InitiativeWorkshop";
import StrategicCascade from "../pages/StrategicCascade";
import PricingPackaging from "../pages/PricingPackaging";
import CompetitiveBenchmarking from "../pages/CompetitiveBenchmarking";
import MarketSizing from "../pages/MarketSizing";
import UnitEconomics from "../pages/UnitEconomics";
import Porter from "../pages/Porter";
import PorterFiveForces from "../pages/PorterFiveForces";
import ThreeHorizons from "../pages/ThreeHorizons";
import GeMcKinsey from "../pages/GeMcKinsey";
import RiskAssessment from "../pages/RiskAssessment";
import StakeholderMapping from "../pages/StakeholderMapping";
import CoreCompetency from "../pages/CoreCompetency";
import Vrio from "../pages/Vrio";
import Workshop from "../pages/Workshop";
import Dashboard from "../pages/Dashboard";
import * as swotFixture from "../fixtures/swot";

export const PAGES = { home: Home, library: Library, work: MyWork, market_gap: MarketGap, offer_fit: OfferFit, product_analytics: ProductAnalytics, social_media_strategy: SocialMediaStrategy, content_calendar: ContentCalendar, lead_management: LeadManagement, sales_pipeline: SalesPipeline, moscow_prioritization: MoscowPrioritization, ice_scoring: IceScoring, recruitment_funnel: RecruitmentFunnel, hiring_scorecard: HiringScorecard, onboarding_roadmap: OnboardingRoadmap, compliance_hub: ComplianceHub, team_capacity_heatmap: TeamCapacityHeatmap, customer_health_scorecard: CustomerHealthScorecard, user_persona: UserPersona, customer_journey: CustomerJourney, jtbd_workshop: JtbdWorkshop, empathy_map: EmpathyMap, investor_relations: InvestorRelations, equity_management: EquityManagement, pl_forecasting: PlForecasting, cash_flow_projection: CashFlowProjection, tell_show_tell: TellShowTell, communication_audit: CommunicationAudit, logic_tree: LogicTree, mece: Mece, bluf_workshop: BlufWorkshop, pyramid: Pyramid, cynefin_framework: CynefinFramework, five_whys: FiveWhys, hero_journey: HeroJourney, scqa: Scqa, prep_framework: PrepFramework, star_framework: StarFramework, issue_tree: IssueTree, burn_rate: BurnRate, lean_canvas: LeanCanvas, performance_review: PerformanceReview, three_sixty_feedback: ThreeSixtyFeedback, capacity_planning: CapacityPlanning, project_workspace: ProjectWorkspace, critical_path: CriticalPath, sprint_planning: SprintPlanning, retrospective: Retrospective, skill_matrix: SkillMatrix, raci: Raci, project_charter: ProjectCharter, product_roadmap: ProductRoadmap, okr: Okr, eisenhower_matrix: EisenhowerMatrix, innovation_sandbox: InnovationSandbox, systems_thinking: SystemsThinking, decision_sir: SirWorkshop, mckinsey_7s: Mckinsey7s, balanced_scorecard: BalancedScorecard, gtm_strategy: GtmStrategy, first_principles: FirstPrinciples, hypothesis: Hypothesis, initiative_workshop: InitiativeWorkshop, strategic_cascade: StrategicCascade, pricing_packaging: PricingPackaging, competitive_benchmarking: CompetitiveBenchmarking, market_sizing: MarketSizing, unit_economics: UnitEconomics, porter: Porter, porter_five_forces: PorterFiveForces, three_horizons: ThreeHorizons, ge_mckinsey: GeMcKinsey, risk_assessment: RiskAssessment, stakeholder_mapping: StakeholderMapping, core_competency: CoreCompetency, vrio: Vrio, swot: Workshop, swot_results: Dashboard };
const TITLES = Object.fromEntries(SAMPLE_WORK.map((w) => [w.type, w.title]));

export const asText = (v) =>
  typeof v === "number" ? `${v}k` : Array.isArray(v) ? v.map(asText) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, asText(x)])) : v;

function installMockApi(screen, variant, plan) {
  const stored = structuredClone((variant === "new" ? TOOL_CONFIG[screen]?.buildData?.() : FIXTURES[screen]?.[variant === "text" ? "full" : variant]) ?? {});
  const data = variant === "text" ? asText(stored) : stored;
  const ai = plan !== "free";
  Object.assign(api, {
    getFrameworks: async () => ({ frameworks }),
    listDocuments: async () => ({ documents: variant === "empty" ? [] : SAMPLE_WORK }),
    getSessions: async () => ({ sessions: [] }),
    getSession: async () =>
      structuredClone(variant !== "full" ? swotFixture.fresh : screen === "swot_results" ? swotFixture.committed : swotFixture.full),
    updateSession: async (id, patch) => ({ ...patch }),
    generateAnalysis: async (id, contextText) => ({ session: { ...swotFixture.full, contextText }, analysis: swotFixture.analysis }),
    commitSession: async () => swotFixture.committed,
    getBillingStatus: async () => ({ plan, aiIncluded: ai }),
    getDocument: async () => {
      if (variant === "loading") return new Promise(() => {});
      if (variant === "error") throw new TypeError("Failed to fetch");
      return { id: 1, type: screen, title: TITLES[screen] || FIXTURES[screen]?.title || "Sample", data };
    },
    updateDocument: async (id, patch) => ({ id, type: screen, ...patch }),
    aiCoach: async () => ({
      reply: "Two things to look at.",
      suggestions: [{ id: "s1", title: "Add seasonality", body: "Sign-ups dipped in July and August last year too.", action: { type: "add_branch", payload: { text: "Seasonal dip, same as last summer" } } }],
    }),
    aiNarrative: async () => ({ text: "Sample pitch text." }),
    aiRecommend: async () => ({ recommendations: [] }),
  });
  resetPlanCache();
}

export default function Gallery() {
  const { screen, variant = "full" } = useParams();
  const [params] = useSearchParams();
  const plan = params.get("plan") || "free";
  useMemo(() => installMockApi(screen, variant, plan), [screen, variant, plan]);
  const Page = PAGES[screen];
  if (!Page) return <p style={{ padding: 24 }}>Screens: {Object.keys(PAGES).join(", ")}</p>;
  return <Page key={`${screen}-${variant}-${plan}`} />;
}
