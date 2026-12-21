import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import SignIn from "./pages/SignIn";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute";
import PageBoundary from "./components/PageBoundary";
import { page } from "./lib/page";

// Each page is its own download, so the first screen doesn't wait for the other 80.
const Library = page(() => import("./pages/Library"));
const MyWork = page(() => import("./pages/MyWork"));

// Dev-only screen gallery with sample data (dropped from production builds).
const Gallery = import.meta.env.DEV ? lazy(() => import("./dev/Gallery")) : null;
const Workshop = page(() => import("./pages/Workshop"));
const Dashboard = page(() => import("./pages/Dashboard"));
const IssueTree = page(() => import("./pages/IssueTree"));
const Mece = page(() => import("./pages/Mece"));
const Pyramid = page(() => import("./pages/Pyramid"));
const Scqa = page(() => import("./pages/Scqa"));
const LogicTree = page(() => import("./pages/LogicTree"));
const SystemsThinking = page(() => import("./pages/SystemsThinking"));
const FirstPrinciples = page(() => import("./pages/FirstPrinciples"));
const Hypothesis = page(() => import("./pages/Hypothesis"));
const GeMcKinsey = page(() => import("./pages/GeMcKinsey"));
const ThreeHorizons = page(() => import("./pages/ThreeHorizons"));
const Porter = page(() => import("./pages/Porter"));
const StrategicCascade = page(() => import("./pages/StrategicCascade"));
const CoreCompetency = page(() => import("./pages/CoreCompetency"));
const LeanCanvas = page(() => import("./pages/LeanCanvas"));
const Vrio = page(() => import("./pages/Vrio"));
const Okr = page(() => import("./pages/Okr"));
const ProductRoadmap = page(() => import("./pages/ProductRoadmap"));
const ProjectCharter = page(() => import("./pages/ProjectCharter"));
const Raci = page(() => import("./pages/Raci"));
const Retrospective = page(() => import("./pages/Retrospective"));
const SprintPlanning = page(() => import("./pages/SprintPlanning"));
const CriticalPath = page(() => import("./pages/CriticalPath"));
const ProjectWorkspace = page(() => import("./pages/ProjectWorkspace"));
const BurnRate = page(() => import("./pages/BurnRate"));
const CapacityPlanning = page(() => import("./pages/CapacityPlanning"));
const SkillMatrix = page(() => import("./pages/SkillMatrix"));
const UnitEconomics = page(() => import("./pages/UnitEconomics"));
const ThreeSixtyFeedback = page(() => import("./pages/ThreeSixtyFeedback"));
const CompetitiveBenchmarking = page(() => import("./pages/CompetitiveBenchmarking"));
const MarketSizing = page(() => import("./pages/MarketSizing"));
const PerformanceReview = page(() => import("./pages/PerformanceReview"));
const CommunicationAudit = page(() => import("./pages/CommunicationAudit"));
const PrepFramework = page(() => import("./pages/PrepFramework"));
const StarFramework = page(() => import("./pages/StarFramework"));
const BlufWorkshop = page(() => import("./pages/BlufWorkshop"));
const SirWorkshop = page(() => import("./pages/SirWorkshop"));
const TellShowTell = page(() => import("./pages/TellShowTell"));
const InitiativeWorkshop = page(() => import("./pages/InitiativeWorkshop"));
const CashFlowProjection = page(() => import("./pages/CashFlowProjection"));
const EmpathyMap = page(() => import("./pages/EmpathyMap"));
const JtbdWorkshop = page(() => import("./pages/JtbdWorkshop"));
const PlForecasting = page(() => import("./pages/PlForecasting"));
const CustomerJourney = page(() => import("./pages/CustomerJourney"));
const UserPersona = page(() => import("./pages/UserPersona"));
const EquityManagement = page(() => import("./pages/EquityManagement"));
const GtmStrategy = page(() => import("./pages/GtmStrategy"));
const RiskAssessment = page(() => import("./pages/RiskAssessment"));
const IceScoring = page(() => import("./pages/IceScoring"));
const OfferFit = page(() => import("./pages/OfferFit"));
const MarketGap = page(() => import("./pages/MarketGap"));
const MoscowPrioritization = page(() => import("./pages/MoscowPrioritization"));
const StakeholderMapping = page(() => import("./pages/StakeholderMapping"));
const BalancedScorecard = page(() => import("./pages/BalancedScorecard"));
const ContentCalendar = page(() => import("./pages/ContentCalendar"));
const Mckinsey7s = page(() => import("./pages/Mckinsey7s"));
const SocialMediaStrategy = page(() => import("./pages/SocialMediaStrategy"));
const CustomerHealthScorecard = page(() => import("./pages/CustomerHealthScorecard"));
const OnboardingRoadmap = page(() => import("./pages/OnboardingRoadmap"));
const HiringScorecard = page(() => import("./pages/HiringScorecard"));
const LeadManagement = page(() => import("./pages/LeadManagement"));
const PricingPackaging = page(() => import("./pages/PricingPackaging"));
const RecruitmentFunnel = page(() => import("./pages/RecruitmentFunnel"));
const SalesPipeline = page(() => import("./pages/SalesPipeline"));
const TeamCapacityHeatmap = page(() => import("./pages/TeamCapacityHeatmap"));
const ComplianceHub = page(() => import("./pages/ComplianceHub"));
const ProductAnalytics = page(() => import("./pages/ProductAnalytics"));
const InnovationSandbox = page(() => import("./pages/InnovationSandbox"));
const InvestorRelations = page(() => import("./pages/InvestorRelations"));
const CynefinFramework = page(() => import("./pages/CynefinFramework"));
const FiveWhys = page(() => import("./pages/FiveWhys"));
const EisenhowerMatrix = page(() => import("./pages/EisenhowerMatrix"));
const PorterFiveForces = page(() => import("./pages/PorterFiveForces"));
const HeroJourney = page(() => import("./pages/HeroJourney"));
const Billing = page(() => import("./pages/Billing"));
const SignUp = page(() => import("./pages/SignUp"));
const Account = page(() => import("./pages/Account"));

function App() {
  return (
    <BrowserRouter>
      <PageBoundary>
        <Routes>
          {Gallery && (
            <Route
              path="/dev/gallery/:screen/:variant?"
              element={
                <Suspense fallback={null}>
                  <Gallery />
                </Suspense>
              }
            />
          )}
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/login" element={<Navigate to="/signin" replace />} />
          <Route path="*" element={<NotFound />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            }
          />
          <Route
            path="/library"
            element={
              <ProtectedRoute>
                <Library />
              </ProtectedRoute>
            }
          />
          <Route
            path="/work"
            element={
              <ProtectedRoute>
                <MyWork />
              </ProtectedRoute>
            }
          />
          <Route
            path="/billing"
            element={
              <ProtectedRoute>
                <Billing />
              </ProtectedRoute>
            }
          />
          <Route
            path="/account"
            element={
              <ProtectedRoute>
                <Account />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workshop"
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workshop/:id"
            element={
              <ProtectedRoute>
                <Workshop />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/:id"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/issue-tree/:id"
            element={
              <ProtectedRoute>
                <IssueTree />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mece/:id"
            element={
              <ProtectedRoute>
                <Mece />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pyramid/:id"
            element={
              <ProtectedRoute>
                <Pyramid />
              </ProtectedRoute>
            }
          />
          <Route
            path="/scqa/:id"
            element={
              <ProtectedRoute>
                <Scqa />
              </ProtectedRoute>
            }
          />
          <Route
            path="/logic-tree/:id"
            element={
              <ProtectedRoute>
                <LogicTree />
              </ProtectedRoute>
            }
          />
          <Route
            path="/systems-thinking/:id"
            element={
              <ProtectedRoute>
                <SystemsThinking />
              </ProtectedRoute>
            }
          />
          <Route
            path="/first-principles/:id"
            element={
              <ProtectedRoute>
                <FirstPrinciples />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hypothesis/:id"
            element={
              <ProtectedRoute>
                <Hypothesis />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ge-mckinsey/:id"
            element={
              <ProtectedRoute>
                <GeMcKinsey />
              </ProtectedRoute>
            }
          />
          <Route
            path="/three-horizons/:id"
            element={
              <ProtectedRoute>
                <ThreeHorizons />
              </ProtectedRoute>
            }
          />
          <Route
            path="/porter/:id"
            element={
              <ProtectedRoute>
                <Porter />
              </ProtectedRoute>
            }
          />
          <Route
            path="/strategic-cascade/:id"
            element={
              <ProtectedRoute>
                <StrategicCascade />
              </ProtectedRoute>
            }
          />
          <Route
            path="/core-competency/:id"
            element={
              <ProtectedRoute>
                <CoreCompetency />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lean-canvas/:id"
            element={
              <ProtectedRoute>
                <LeanCanvas />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vrio/:id"
            element={
              <ProtectedRoute>
                <Vrio />
              </ProtectedRoute>
            }
          />
          <Route
            path="/okr/:id"
            element={
              <ProtectedRoute>
                <Okr />
              </ProtectedRoute>
            }
          />
          <Route
            path="/product-roadmap/:id"
            element={
              <ProtectedRoute>
                <ProductRoadmap />
              </ProtectedRoute>
            }
          />
          <Route
            path="/project-charter/:id"
            element={
              <ProtectedRoute>
                <ProjectCharter />
              </ProtectedRoute>
            }
          />
          <Route
            path="/raci/:id"
            element={
              <ProtectedRoute>
                <Raci />
              </ProtectedRoute>
            }
          />
          <Route
            path="/retrospective/:id"
            element={
              <ProtectedRoute>
                <Retrospective />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sprint-planning/:id"
            element={
              <ProtectedRoute>
                <SprintPlanning />
              </ProtectedRoute>
            }
          />
          <Route
            path="/critical-path/:id"
            element={
              <ProtectedRoute>
                <CriticalPath />
              </ProtectedRoute>
            }
          />
          <Route
            path="/project-workspace/:id"
            element={
              <ProtectedRoute>
                <ProjectWorkspace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/burn-rate/:id"
            element={
              <ProtectedRoute>
                <BurnRate />
              </ProtectedRoute>
            }
          />
          <Route
            path="/capacity-planning/:id"
            element={
              <ProtectedRoute>
                <CapacityPlanning />
              </ProtectedRoute>
            }
          />
          <Route
            path="/skill-matrix/:id"
            element={
              <ProtectedRoute>
                <SkillMatrix />
              </ProtectedRoute>
            }
          />
          <Route
            path="/unit-economics/:id"
            element={
              <ProtectedRoute>
                <UnitEconomics />
              </ProtectedRoute>
            }
          />
          <Route
            path="/360-feedback/:id"
            element={
              <ProtectedRoute>
                <ThreeSixtyFeedback />
              </ProtectedRoute>
            }
          />
          <Route
            path="/competitive-benchmarking/:id"
            element={
              <ProtectedRoute>
                <CompetitiveBenchmarking />
              </ProtectedRoute>
            }
          />
          <Route
            path="/market-sizing/:id"
            element={
              <ProtectedRoute>
                <MarketSizing />
              </ProtectedRoute>
            }
          />
          <Route
            path="/performance-review/:id"
            element={
              <ProtectedRoute>
                <PerformanceReview />
              </ProtectedRoute>
            }
          />
          <Route
            path="/communication-audit/:id"
            element={
              <ProtectedRoute>
                <CommunicationAudit />
              </ProtectedRoute>
            }
          />
          <Route
            path="/prep-framework/:id"
            element={
              <ProtectedRoute>
                <PrepFramework />
              </ProtectedRoute>
            }
          />
          <Route
            path="/star-framework/:id"
            element={
              <ProtectedRoute>
                <StarFramework />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bluf-workshop/:id"
            element={
              <ProtectedRoute>
                <BlufWorkshop />
              </ProtectedRoute>
            }
          />
          <Route
            path="/decision-sir/:id"
            element={
              <ProtectedRoute>
                <SirWorkshop />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tell-show-tell/:id"
            element={
              <ProtectedRoute>
                <TellShowTell />
              </ProtectedRoute>
            }
          />
          <Route
            path="/initiative-workshop/:id"
            element={
              <ProtectedRoute>
                <InitiativeWorkshop />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cash-flow-projection/:id"
            element={
              <ProtectedRoute>
                <CashFlowProjection />
              </ProtectedRoute>
            }
          />
          <Route
            path="/empathy-map/:id"
            element={
              <ProtectedRoute>
                <EmpathyMap />
              </ProtectedRoute>
            }
          />
          <Route
            path="/jtbd-workshop/:id"
            element={
              <ProtectedRoute>
                <JtbdWorkshop />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pl-forecasting/:id"
            element={
              <ProtectedRoute>
                <PlForecasting />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer-journey/:id"
            element={
              <ProtectedRoute>
                <CustomerJourney />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user-persona/:id"
            element={
              <ProtectedRoute>
                <UserPersona />
              </ProtectedRoute>
            }
          />
          <Route
            path="/equity-management/:id"
            element={
              <ProtectedRoute>
                <EquityManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/gtm-strategy/:id"
            element={
              <ProtectedRoute>
                <GtmStrategy />
              </ProtectedRoute>
            }
          />
          <Route
            path="/risk-assessment/:id"
            element={
              <ProtectedRoute>
                <RiskAssessment />
              </ProtectedRoute>
            }
          />
          <Route
            path="/market-gap/:id"
            element={
              <ProtectedRoute>
                <MarketGap />
              </ProtectedRoute>
            }
          />
          <Route
            path="/offer-fit/:id"
            element={
              <ProtectedRoute>
                <OfferFit />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ice-scoring/:id"
            element={
              <ProtectedRoute>
                <IceScoring />
              </ProtectedRoute>
            }
          />
          <Route
            path="/moscow-prioritization/:id"
            element={
              <ProtectedRoute>
                <MoscowPrioritization />
              </ProtectedRoute>
            }
          />
          <Route
            path="/stakeholder-mapping/:id"
            element={
              <ProtectedRoute>
                <StakeholderMapping />
              </ProtectedRoute>
            }
          />
          <Route
            path="/balanced-scorecard/:id"
            element={
              <ProtectedRoute>
                <BalancedScorecard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/content-calendar/:id"
            element={
              <ProtectedRoute>
                <ContentCalendar />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mckinsey-7s/:id"
            element={
              <ProtectedRoute>
                <Mckinsey7s />
              </ProtectedRoute>
            }
          />
          <Route
            path="/social-media-strategy/:id"
            element={
              <ProtectedRoute>
                <SocialMediaStrategy />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer-health-scorecard/:id"
            element={
              <ProtectedRoute>
                <CustomerHealthScorecard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/onboarding-roadmap/:id"
            element={
              <ProtectedRoute>
                <OnboardingRoadmap />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hiring-scorecard/:id"
            element={
              <ProtectedRoute>
                <HiringScorecard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lead-management/:id"
            element={
              <ProtectedRoute>
                <LeadManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pricing-packaging/:id"
            element={
              <ProtectedRoute>
                <PricingPackaging />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recruitment-funnel/:id"
            element={
              <ProtectedRoute>
                <RecruitmentFunnel />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sales-pipeline/:id"
            element={
              <ProtectedRoute>
                <SalesPipeline />
              </ProtectedRoute>
            }
          />
          <Route
            path="/team-capacity-heatmap/:id"
            element={
              <ProtectedRoute>
                <TeamCapacityHeatmap />
              </ProtectedRoute>
            }
          />
          <Route
            path="/compliance-hub/:id"
            element={
              <ProtectedRoute>
                <ComplianceHub />
              </ProtectedRoute>
            }
          />
          <Route
            path="/product-analytics/:id"
            element={
              <ProtectedRoute>
                <ProductAnalytics />
              </ProtectedRoute>
            }
          />
          <Route
            path="/innovation-sandbox/:id"
            element={
              <ProtectedRoute>
                <InnovationSandbox />
              </ProtectedRoute>
            }
          />
          <Route
            path="/investor-relations/:id"
            element={
              <ProtectedRoute>
                <InvestorRelations />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cynefin-framework/:id"
            element={
              <ProtectedRoute>
                <CynefinFramework />
              </ProtectedRoute>
            }
          />
          <Route
            path="/five-whys/:id"
            element={
              <ProtectedRoute>
                <FiveWhys />
              </ProtectedRoute>
            }
          />
          <Route
            path="/eisenhower-matrix/:id"
            element={
              <ProtectedRoute>
                <EisenhowerMatrix />
              </ProtectedRoute>
            }
          />
          <Route
            path="/porter-five-forces/:id"
            element={
              <ProtectedRoute>
                <PorterFiveForces />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hero-journey/:id"
            element={
              <ProtectedRoute>
                <HeroJourney />
              </ProtectedRoute>
            }
          />
        </Routes>
      </PageBoundary>
    </BrowserRouter>
  );
}

export default App
