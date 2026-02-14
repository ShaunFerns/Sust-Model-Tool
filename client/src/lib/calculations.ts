import { Assumptions, DeliveryContext, Metrics } from "./types";

export const calculateContextMetrics = (
  context: DeliveryContext,
  assumptions: Assumptions
): Metrics => {
  const { 
    enrolment, 
    lectureHours, 
    tutorialHours, 
    labHours, 
    labCapType, 
    sharedDeliveryPercent,
    revenuePerLearner
  } = context;

  const {
    weeksPerTerm,
    lectureCap,
    tutorialCap,
    labCap,
    staffCostPerHour,
    onCostMultiplier,
    csiWeights
  } = assumptions;

  // 1. Calculate Runs (Groups needed)
  // Shared delivery reduces effective runs for lectures if aggregated (simplified model)
  // For this model, we'll assume "sharedDeliveryPercent" reduces the hours required directly
  // or implies large group teaching. Let's apply it as a reduction factor on hours for simplicity,
  // or better, distinct runs.
  
  const effectiveEnrolment = enrolment;
  
  // Calculate runs needed based on caps
  const lectureRuns = Math.ceil(effectiveEnrolment / lectureCap);
  const tutorialRuns = Math.ceil(effectiveEnrolment / tutorialCap);
  
  // Lab cap logic
  let labRuns = Math.ceil(effectiveEnrolment / labCap);
  if (labCapType === 'soft' && effectiveEnrolment > 0) {
      // Soft cap might allow slight overflow, but for deterministic calc we stick to ceil
      // Maybe soft cap implies we can stretch by 10% before splitting?
      // Let's implement: if overflow is < 10% of cap, don't split.
      const rawRuns = effectiveEnrolment / labCap;
      if (rawRuns > Math.floor(rawRuns) && (effectiveEnrolment % labCap) <= (labCap * 0.1)) {
        labRuns = Math.floor(rawRuns); 
      }
  }

  // 2. Calculate Total Staff Hours
  // (Hours per week * Weeks * Runs) * (1 - Shared%) ?? 
  // Let's apply shared percent as "External" or "Shared" load which might be cost-saved.
  // Actually, shared delivery usually means teaching assumes X% is covered by another module/programme
  // or is co-taught. We'll reduce billable hours by that percent.
  const sharedFactor = 1 - (sharedDeliveryPercent / 100);

  const totalLectureHours = lectureHours * weeksPerTerm * lectureRuns * sharedFactor;
  const totalTutorialHours = tutorialHours * weeksPerTerm * tutorialRuns * sharedFactor;
  const totalLabHours = labHours * weeksPerTerm * labRuns * sharedFactor;

  const totalStaffHours = totalLectureHours + totalTutorialHours + totalLabHours;

  // 3. Calculate Cost
  const totalDeliveryCost = totalStaffHours * staffCostPerHour * onCostMultiplier;

  // 4. Revenue & Unit Cost
  const totalRevenue = effectiveEnrolment * revenuePerLearner;
  const costPerLearner = effectiveEnrolment > 0 ? totalDeliveryCost / effectiveEnrolment : 0;

  // 5. Break Even
  // Fixed costs are 0 in this simple model, so we look at variable contribution.
  // Actually, delivery cost is treated as semi-fixed (step costs).
  // Break even learners = Total Cost / Revenue Per Learner
  const breakEvenLearners = revenuePerLearner > 0 ? Math.ceil(totalDeliveryCost / revenuePerLearner) : 0;

  // 6. CSI (Sustainability Index)
  // Normalize metrics to 0-100 scale for component scores.
  
  // Financial Score: Revenue / Cost (Target > 1.5)
  // We cap at 2.0 ratio for 100 score? 
  // Let's say Ratio 2.0 = 100, Ratio 1.0 = 50, Ratio 0.5 = 25.
  const costRatio = totalDeliveryCost > 0 ? totalRevenue / totalDeliveryCost : 0;
  const financialScore = Math.min(Math.max(costRatio * 50, 0), 100); 

  // Staffing Score: Hours per learner (Lower is better)
  // Benchmark: 10 hours per learner = 50? 
  // Let's use: (1 - (HoursPerLearner / 40)) * 100 ??
  const hoursPerLearner = effectiveEnrolment > 0 ? totalStaffHours / effectiveEnrolment : 0;
  // If 5 hours/learner -> Good. If 20 hours/learner -> Bad.
  // Let's arbitrary norm: 20hrs = 0, 0hrs = 100.
  const staffingScore = Math.max(0, 100 - (hoursPerLearner * 5));

  // Efficiency Score: Fill rate of groups?
  // Average group size / Cap
  // Weighted average of fill rates.
  const lectureFill = lectureCap > 0 ? (effectiveEnrolment / lectureRuns) / lectureCap : 0;
  const tutorialFill = tutorialCap > 0 ? (effectiveEnrolment / tutorialRuns) / tutorialCap : 0;
  const efficiencyScore = ((lectureFill * 0.4) + (tutorialFill * 0.6)) * 100; // Weighted

  const csiScore = (
    (financialScore * csiWeights.financial) +
    (staffingScore * csiWeights.staffing) +
    (efficiencyScore * csiWeights.efficiency)
  ); // Assuming weights sum to ~1

  return {
    totalStaffHours,
    totalDeliveryCost,
    costPerLearner,
    totalRevenue,
    breakEvenLearners,
    csiScore,
    csiComponents: {
      financial: financialScore,
      staffing: staffingScore,
      efficiency: efficiencyScore
    },
    runsPerComponent: {
      lectures: lectureRuns,
      tutorials: tutorialRuns,
      labs: labRuns
    }
  };
};

export const calculateAggregateMetrics = (
  contexts: DeliveryContext[],
  assumptions: Assumptions
): Metrics => {
  // Summing up logic for multiple contexts (Programme level)
  
  const individualMetrics = contexts.map(c => calculateContextMetrics(c, assumptions));
  
  // Aggregates
  const totalStaffHours = individualMetrics.reduce((sum, m) => sum + m.totalStaffHours, 0);
  const totalDeliveryCost = individualMetrics.reduce((sum, m) => sum + m.totalDeliveryCost, 0);
  const totalRevenue = individualMetrics.reduce((sum, m) => sum + m.totalRevenue, 0);
  
  const totalEnrolment = contexts.reduce((sum, c) => sum + c.enrolment, 0);
  const costPerLearner = totalEnrolment > 0 ? totalDeliveryCost / totalEnrolment : 0;
  const breakEvenLearners = individualMetrics.reduce((sum, m) => sum + m.breakEvenLearners, 0); // Simplified sum

  // CSI needs re-calculation based on aggregates
  const costRatio = totalDeliveryCost > 0 ? totalRevenue / totalDeliveryCost : 0;
  const financialScore = Math.min(Math.max(costRatio * 50, 0), 100);

  const hoursPerLearner = totalEnrolment > 0 ? totalStaffHours / totalEnrolment : 0;
  const staffingScore = Math.max(0, 100 - (hoursPerLearner * 5));

  // Average efficiency across contexts
  const efficiencyScore = individualMetrics.reduce((sum, m) => sum + m.csiComponents.efficiency, 0) / (individualMetrics.length || 1);

  const csiScore = (
    (financialScore * assumptions.csiWeights.financial) +
    (staffingScore * assumptions.csiWeights.staffing) +
    (efficiencyScore * assumptions.csiWeights.efficiency)
  );

  return {
    totalStaffHours,
    totalDeliveryCost,
    costPerLearner,
    totalRevenue,
    breakEvenLearners,
    csiScore,
    csiComponents: {
      financial: financialScore,
      staffing: staffingScore,
      efficiency: efficiencyScore
    },
    runsPerComponent: {
      lectures: individualMetrics.reduce((sum, m) => sum + m.runsPerComponent.lectures, 0),
      tutorials: individualMetrics.reduce((sum, m) => sum + m.runsPerComponent.tutorials, 0),
      labs: individualMetrics.reduce((sum, m) => sum + m.runsPerComponent.labs, 0),
    }
  };
};
