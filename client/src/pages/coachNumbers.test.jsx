import { screen } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectNoSaveOnOpen } from "../test/pageKit";
import { FIXTURES } from "../fixtures";
import CapacityPlanning from "./CapacityPlanning";
import CashFlowProjection from "./CashFlowProjection";
import CommunicationAudit from "./CommunicationAudit";
import CriticalPath from "./CriticalPath";
import CustomerHealthScorecard from "./CustomerHealthScorecard";
import EquityManagement from "./EquityManagement";
import GeMcKinsey from "./GeMcKinsey";
import HiringScorecard from "./HiringScorecard";
import JtbdWorkshop from "./JtbdWorkshop";
import PlForecasting from "./PlForecasting";
import ProjectWorkspace from "./ProjectWorkspace";
import RecruitmentFunnel from "./RecruitmentFunnel";
import RiskAssessment from "./RiskAssessment";
import SprintPlanning from "./SprintPlanning";
import StakeholderMapping from "./StakeholderMapping";
import TeamCapacityHeatmap from "./TeamCapacityHeatmap";

async function suggest(Page, type, action, label) {
  renderFrameworkPage(Page, { route: "tool", type, fixture: FIXTURES[type].full, planName: "pro" });
  await frameReady();
  await applyCoach(action, label);
}

// A coach value the page can't read is turned down, never saved as 0 or a made-up default.
test.each([
  ["cash_flow_projection", CashFlowProjection, "add_month", "Add this month", { label: "Jan", inflow: "$18,000", outflow: 100 }],
  ["customer_health_scorecard", CustomerHealthScorecard, "add_account", "Add this account", { name: "Pine", score: 50, arr: "$30k" }],
  ["customer_health_scorecard", CustomerHealthScorecard, "add_account", "Add this account", { name: "Pine", score: "8/10", arr: 1 }],
  ["equity_management", EquityManagement, "add_shareholder", "Add to the cap table", { name: "Rho", type: "Common", shares: "300,000" }],
  ["equity_management", EquityManagement, "add_shareholder", "Add to the cap table", { name: "Rho", type: "Preferred (Z)", shares: 5 }],
  ["hiring_scorecard", HiringScorecard, "add_criterion", "Add this criterion", { label: "Ownership", weight: "15%" }],
  ["pl_forecasting", PlForecasting, "add_line", "Add this line", { kind: "expense", label: "Legal", amount: "$900" }],
  ["recruitment_funnel", RecruitmentFunnel, "add_source", "Add this source", { name: "Meetups", count: "about 40" }],
  ["team_capacity_heatmap", TeamCapacityHeatmap, "add_department", "Add this team", { name: "Sales", capacityHours: "40 hours" }],
  ["communication_audit", CommunicationAudit, "add_term", "Track this phrase", { term: "robust", count: "a lot" }],
  ["capacity_planning", CapacityPlanning, "add_member", "Add to the team", { name: "Ana", capacityHours: "32h" }],
  ["critical_path", CriticalPath, "add_task", "Add this task", { name: "Launch", duration: "3 days" }],
  ["ge_mckinsey", GeMcKinsey, "add_unit", "Add this unit", { name: "Services", revenue: "$2M" }],
  ["project_workspace", ProjectWorkspace, "add_task", "Add to the plan", { name: "Launch", start: "2026-01-05", duration: "2 weeks" }],
  ["project_workspace", ProjectWorkspace, "add_task", "Add to the plan", { name: "Launch", start: "2026-02-31", duration: 5 }],
  ["sprint_planning", SprintPlanning, "add_task", "Add to the backlog", { title: "Export", points: "small" }],
  ["jtbd_workshop", JtbdWorkshop, "add_opportunity", "Score this opportunity", { name: "Intake", importance: "high", satisfaction: 2 }],
  ["risk_assessment", RiskAssessment, "add_risk", "Add to the register", { description: "Outage", likelihood: "4/5", impact: 3 }],
  ["stakeholder_mapping", StakeholderMapping, "add_stakeholder", "Add to the map", { name: "Dana", power: "70%", interest: 50 }],
])("%s turns down a coach suggestion it can't read: %#", async (type, Page, action, label, payload) => {
  await suggest(Page, type, { type: action, payload }, label);
  expect(screen.getByText(/couldn't be added automatically/)).toBeInTheDocument();
  expectNoSaveOnOpen();
});

/** Every object anywhere in the data. */
const objectsIn = (v) => (v && typeof v === "object" ? [v, ...Object.values(v).flatMap(objectsIn)] : []);

// Number text still works, and a missing number still takes the page's usual starting value.
test.each([
  ["cash_flow_projection", CashFlowProjection, "add_month", "Add this month", { label: "Jan", inflow: "18000" }, { label: "Jan", inflow: 18000, outflow: 0 }],
  ["customer_health_scorecard", CustomerHealthScorecard, "add_account", "Add this account", { name: "Pine", arr: "30000" }, { name: "Pine", score: "", arr: 30000 }],
  ["equity_management", EquityManagement, "add_shareholder", "Add to the cap table", { name: "Rho", type: "Common", shares: "300000" }, { name: "Rho", type: "Common", shares: 300000 }],
  ["hiring_scorecard", HiringScorecard, "add_criterion", "Add this criterion", { label: "Ownership", weight: "15" }, { label: "Ownership", weight: 15 }],
  ["pl_forecasting", PlForecasting, "add_line", "Add this line", { kind: "expense", label: "Legal", amount: "900" }, { label: "Legal", amount: 900 }],
  ["recruitment_funnel", RecruitmentFunnel, "add_source", "Add this source", { name: "Meetups", count: "40" }, { name: "Meetups", count: 40 }],
  ["team_capacity_heatmap", TeamCapacityHeatmap, "add_department", "Add this team", { name: "Sales" }, { name: "Sales", capacityHours: 40 }],
  ["communication_audit", CommunicationAudit, "add_term", "Track this phrase", { term: "robust", count: "3" }, { count: 3 }],
  ["capacity_planning", CapacityPlanning, "add_member", "Add to the team", { name: "Ana", capacityHours: "32" }, { name: "Ana", capacityHours: 32 }],
  ["critical_path", CriticalPath, "add_task", "Add this task", { name: "Launch" }, { name: "Launch", duration: 1 }],
  ["ge_mckinsey", GeMcKinsey, "add_unit", "Add this unit", { name: "Services", revenue: "900" }, { name: "Services", revenue: 900 }],
  ["project_workspace", ProjectWorkspace, "add_task", "Add to the plan", { name: "Launch", start: "2026-01-05", duration: "5" }, { name: "Launch", start: "2026-01-05", duration: 5 }],
  ["sprint_planning", SprintPlanning, "add_task", "Add to the backlog", { title: "Export", points: "3" }, { title: "Export", points: 3 }],
  ["jtbd_workshop", JtbdWorkshop, "add_opportunity", "Score this opportunity", { name: "Intake", importance: "8", satisfaction: 2 }, { name: "Intake", importance: 8, satisfaction: 2 }],
  ["risk_assessment", RiskAssessment, "add_risk", "Add to the register", { description: "Outage", likelihood: "4", impact: 3 }, { description: "Outage", likelihood: 4, impact: 3 }],
  ["stakeholder_mapping", StakeholderMapping, "add_stakeholder", "Add to the map", { name: "Dana", power: "70" }, { name: "Dana", power: 70, interest: 50 }],
])("%s adds a coach suggestion with a readable number", async (type, Page, action, label, payload, expected) => {
  await suggest(Page, type, { type: action, payload }, label);
  expect(objectsIn(lastSavedData())).toContainEqual(expect.objectContaining(expected));
});
