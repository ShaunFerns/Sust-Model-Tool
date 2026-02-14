export interface Assumptions {
  staffCostPerHour: number;
  onCostMultiplier: number; // e.g., 1.4 for 40%
  weeksPerTerm: number;
  lectureCap: number;
  tutorialCap: number;
  labCap: number;
  breakEvenMode: 'revenue' | 'learners';
  csiWeights: {
    financial: number;
    staffing: number;
    efficiency: number;
  };
  // Metadata fields
  moduleCode?: string;
  moduleTitle?: string;
  programmeName?: string;
}

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  staffCostPerHour: 260,
  onCostMultiplier: 1.42,
  weeksPerTerm: 15,
  lectureCap: 200,
  tutorialCap: 20,
  labCap: 20,
  breakEvenMode: 'learners',
  csiWeights: {
    financial: 0.5,
    staffing: 0.3,
    efficiency: 0.2
  },
  moduleCode: "",
  moduleTitle: "",
  programmeName: ""
};

export type DeliveryType = 'lecture' | 'tutorial' | 'lab' | 'seminar' | 'online';

export interface DeliveryContext {
  id: string;
  name: string; // e.g., "Full Time - Year 1"
  enrolment: number;
  
  // Weekly hours per type
  lectureHours: number;
  tutorialHours: number;
  labHours: number;
  
  // Settings
  labCapType: 'hard' | 'soft';
  aggregationEnabled: boolean;
  sharedDeliveryPercent: number; // 0-100
  localOnlyConstraint: boolean;
  
  // Pricing/Revenue (simplified for model)
  revenuePerLearner: number;
}

export interface Scenario {
  id: string;
  name: string; // "Scenario A", etc.
  contexts: DeliveryContext[];
  color: string;
}

// Calculated Metrics
export interface Metrics {
  totalStaffHours: number;
  totalDeliveryCost: number;
  costPerLearner: number;
  totalRevenue: number;
  breakEvenLearners: number;
  csiScore: number;
  csiComponents: {
    financial: number;
    staffing: number;
    efficiency: number;
  };
  runsPerComponent: {
    lectures: number;
    tutorials: number;
    labs: number;
  };
}

export interface AppState {
  assumptions: Assumptions;
  baseline: DeliveryContext[];
  scenarios: Scenario[];
}
