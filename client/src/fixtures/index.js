import * as team_capacity_heatmap from "./team_capacity_heatmap.js";
import * as customer_health_scorecard from "./customer_health_scorecard.js";
import * as user_persona from "./user_persona.js";
import * as customer_journey from "./customer_journey.js";
import * as jtbd_workshop from "./jtbd_workshop.js";
import * as empathy_map from "./empathy_map.js";
import * as investor_relations from "./investor_relations.js";
import * as equity_management from "./equity_management.js";
import * as pl_forecasting from "./pl_forecasting.js";
import * as cash_flow_projection from "./cash_flow_projection.js";
import * as tell_show_tell from "./tell_show_tell.js";
import * as communication_audit from "./communication_audit.js";
import * as logic_tree from "./logic_tree.js";
import * as mece from "./mece.js";
import * as bluf_workshop from "./bluf_workshop.js";
import * as pyramid from "./pyramid.js";
import * as cynefin_framework from "./cynefin_framework.js";
import * as five_whys from "./five_whys.js";
import * as hero_journey from "./hero_journey.js";
import * as scqa from "./scqa.js";
import * as prep_framework from "./prep_framework.js";
import * as star_framework from "./star_framework.js";
import * as issue_tree from "./issue_tree.js";
import * as burn_rate from "./burn_rate.js";
import * as lean_canvas from "./lean_canvas.js";
import * as performance_review from "./performance_review.js";
import * as three_sixty_feedback from "./three_sixty_feedback.js";
import * as capacity_planning from "./capacity_planning.js";
import * as project_workspace from "./project_workspace.js";
import * as critical_path from "./critical_path.js";
import * as sprint_planning from "./sprint_planning.js";
import * as retrospective from "./retrospective.js";
import * as skill_matrix from "./skill_matrix.js";
import * as raci from "./raci.js";
import * as project_charter from "./project_charter.js";
import * as product_roadmap from "./product_roadmap.js";
import * as okr from "./okr.js";
import * as eisenhower_matrix from "./eisenhower_matrix.js";
import * as innovation_sandbox from "./innovation_sandbox.js";
import * as systems_thinking from "./systems_thinking.js";
import * as decision_sir from "./decision_sir.js";
import * as mckinsey_7s from "./mckinsey_7s.js";
import * as balanced_scorecard from "./balanced_scorecard.js";
import * as gtm_strategy from "./gtm_strategy.js";
import * as first_principles from "./first_principles.js";
import * as hypothesis from "./hypothesis.js";
import * as initiative_workshop from "./initiative_workshop.js";
import * as strategic_cascade from "./strategic_cascade.js";
import * as pricing_packaging from "./pricing_packaging.js";
import * as competitive_benchmarking from "./competitive_benchmarking.js";
import * as market_sizing from "./market_sizing.js";
import * as unit_economics from "./unit_economics.js";
import * as porter from "./porter.js";
import * as porter_five_forces from "./porter_five_forces.js";
import * as three_horizons from "./three_horizons.js";
import * as ge_mckinsey from "./ge_mckinsey.js";
import * as risk_assessment from "./risk_assessment.js";
import * as stakeholder_mapping from "./stakeholder_mapping.js";
import * as core_competency from "./core_competency.js";
import * as vrio from "./vrio.js";

export const FIXTURES = { team_capacity_heatmap, customer_health_scorecard, user_persona, customer_journey, jtbd_workshop, empathy_map, investor_relations, equity_management, pl_forecasting, cash_flow_projection, tell_show_tell, communication_audit, logic_tree, mece, bluf_workshop, pyramid, cynefin_framework, five_whys, hero_journey, scqa, prep_framework, star_framework, issue_tree, burn_rate, lean_canvas, performance_review, three_sixty_feedback, capacity_planning, project_workspace, critical_path, sprint_planning, retrospective, skill_matrix, raci, project_charter, product_roadmap, okr, eisenhower_matrix, innovation_sandbox, systems_thinking, decision_sir, mckinsey_7s, balanced_scorecard, gtm_strategy, first_principles, hypothesis, initiative_workshop, strategic_cascade, pricing_packaging, competitive_benchmarking, market_sizing, unit_economics, porter, porter_five_forces, three_horizons, ge_mckinsey, risk_assessment, stakeholder_mapping, core_competency, vrio };

export const SAMPLE_WORK = [
  { id: 1, type: "issue_tree", title: "Why are trial sign-ups down 18% since July?", updatedAt: new Date(Date.now() - 2 * 3600e3).toISOString() },
  { id: 2, type: "burn_rate", title: "Runway after the October hire", updatedAt: new Date(Date.now() - 26 * 3600e3).toISOString() },
  { id: 3, type: "lean_canvas", title: "Meal kits for night-shift nurses", updatedAt: new Date(Date.now() - 3 * 86400e3).toISOString() },
];
