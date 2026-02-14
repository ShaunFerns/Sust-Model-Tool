import React, { createContext, useContext, useState, useEffect } from "react";
import { AppState, Assumptions, DEFAULT_ASSUMPTIONS, DeliveryContext, Scenario } from "./types";
import { v4 as uuidv4 } from "uuid";

interface SustainabilityContextType extends AppState {
  setAssumptions: (assumptions: Assumptions) => void;
  addBaselineContext: (context: DeliveryContext) => void;
  updateBaselineContext: (id: string, updates: Partial<DeliveryContext>) => void;
  removeBaselineContext: (id: string) => void;
  addScenario: (scenario: Scenario) => void;
  updateScenario: (id: string, updates: Partial<Scenario>) => void;
  removeScenario: (id: string) => void;
  resetToDefaults: () => void;
}

const SustainabilityContext = createContext<SustainabilityContextType | undefined>(undefined);

export const SustainabilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Initial Mock Data
  const initialContext: DeliveryContext = {
    id: "1",
    name: "Standard Delivery (FT)",
    enrolment: 20,
    lectureHours: 2,
    tutorialHours: 1,
    labHours: 2,
    labCapType: 'hard',
    aggregationEnabled: true,
    sharedDeliveryPercent: 0,
    localOnlyConstraint: false,
    revenuePerLearner: 660
  };

  const [assumptions, setAssumptions] = useState<Assumptions>(DEFAULT_ASSUMPTIONS);
  const [baseline, setBaseline] = useState<DeliveryContext[]>([initialContext]);
  const [scenarios, setScenarios] = useState<Scenario[]>([
    {
      id: "scenario-a",
      name: "Scenario A: High Growth",
      contexts: [{...initialContext, enrolment: 40, name: "Growth Mode"}],
      color: "var(--color-chart-1)"
    }
  ]);

  const addBaselineContext = (context: DeliveryContext) => {
    setBaseline([...baseline, context]);
  };

  const updateBaselineContext = (id: string, updates: Partial<DeliveryContext>) => {
    setBaseline(baseline.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const removeBaselineContext = (id: string) => {
    setBaseline(baseline.filter(c => c.id !== id));
  };

  const addScenario = (scenario: Scenario) => {
    setScenarios([...scenarios, scenario]);
  };

  const updateScenario = (id: string, updates: Partial<Scenario>) => {
    setScenarios(scenarios.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const removeScenario = (id: string) => {
    setScenarios(scenarios.filter(s => s.id !== id));
  };

  const resetToDefaults = () => {
    setAssumptions(DEFAULT_ASSUMPTIONS);
    setBaseline([initialContext]);
    setScenarios([]);
  };

  return (
    <SustainabilityContext.Provider
      value={{
        assumptions,
        baseline,
        scenarios,
        setAssumptions,
        addBaselineContext,
        updateBaselineContext,
        removeBaselineContext,
        addScenario,
        updateScenario,
        removeScenario,
        resetToDefaults
      }}
    >
      {children}
    </SustainabilityContext.Provider>
  );
};

export const useSustainability = () => {
  const context = useContext(SustainabilityContext);
  if (!context) {
    throw new Error("useSustainability must be used within a SustainabilityProvider");
  }
  return context;
};
