import React from "react";
import { useSustainability } from "@/lib/store";
import { Layout } from "@/components/Layout";
import { calculateAggregateMetrics } from "@/lib/calculations";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Plus, Copy, Trash2, RefreshCw } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { Scenario, DeliveryContext } from "@/lib/types";

export default function ScenariosPage() {
  const { baseline, scenarios, assumptions, addScenario, updateScenario, removeScenario } = useSustainability();
  
  const formatCurrency = (val: number) => {
     return new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(val);
  };

  // Helper to deep copy contexts for a new scenario
  const createScenarioFromBaseline = () => {
    const newScenario: Scenario = {
      id: uuidv4(),
      name: `Scenario ${String.fromCharCode(65 + scenarios.length)}`, // A, B, C...
      contexts: JSON.parse(JSON.stringify(baseline)), // Deep copy
      color: `var(--color-chart-${(scenarios.length % 4) + 2})`
    };
    addScenario(newScenario);
  };

  const updateScenarioContext = (scenarioId: string, contextId: string, updates: Partial<DeliveryContext>) => {
    const scenario = scenarios.find(s => s.id === scenarioId);
    if (!scenario) return;

    const newContexts = scenario.contexts.map(c => 
      c.id === contextId ? { ...c, ...updates } : c
    );
    updateScenario(scenarioId, { contexts: newContexts });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Scenario Builder</h1>
            <p className="text-muted-foreground mt-2">
              Model alternative futures by adjusting variables.
            </p>
          </div>
          <Button onClick={createScenarioFromBaseline} className="gap-2">
            <Plus className="w-4 h-4" /> New Scenario
          </Button>
        </div>

        {scenarios.length === 0 ? (
          <div className="text-center py-20 bg-muted/20 rounded-lg border border-dashed">
            <Copy className="w-12 h-12 mx-auto text-muted-foreground opacity-50 mb-4" />
            <h3 className="text-lg font-medium">No Scenarios Created</h3>
            <p className="text-muted-foreground mb-6">Create a scenario based on your baseline to start modelling.</p>
            <Button onClick={createScenarioFromBaseline}>Create Scenario A</Button>
          </div>
        ) : (
          <Tabs defaultValue={scenarios[0].id} className="w-full">
            <TabsList className="mb-4">
              {scenarios.map(s => (
                <TabsTrigger key={s.id} value={s.id}>{s.name}</TabsTrigger>
              ))}
            </TabsList>
            
            {scenarios.map(scenario => {
              const metrics = calculateAggregateMetrics(scenario.contexts, assumptions);
              
              return (
                <TabsContent key={scenario.id} value={scenario.id} className="space-y-6">
                  {/* Sticky Header for Metrics */}
                  <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b pb-4 pt-2 -mx-4 px-4 md:-mx-8 md:px-8 mb-6">
                    <div className="flex items-center justify-between mb-4">
                       <div className="flex items-center gap-4">
                         <Input 
                           value={scenario.name} 
                           onChange={(e) => updateScenario(scenario.id, { name: e.target.value })}
                           className="font-bold text-lg w-[250px]"
                         />
                         <Button variant="ghost" size="icon" className="text-destructive" onClick={() => removeScenario(scenario.id)}>
                            <Trash2 className="w-4 h-4" />
                         </Button>
                       </div>
                       <div className="flex gap-6 text-sm">
                         <div>
                            <span className="text-muted-foreground block text-xs">Total Cost</span>
                            <span className="font-bold font-mono">{formatCurrency(metrics.totalDeliveryCost)}</span>
                         </div>
                         <div>
                            <span className="text-muted-foreground block text-xs">CSI Score (0-1)</span>
                            <span className={`font-bold font-mono ${metrics.csiScore > 75 ? 'text-emerald-600' : 'text-amber-600'}`}>
                              {(metrics.csiScore / 100).toFixed(2)}
                            </span>
                         </div>
                         <div>
                            <span className="text-muted-foreground block text-xs">Break-even</span>
                            <span className="font-bold font-mono">{metrics.breakEvenLearners} students</span>
                         </div>
                       </div>
                    </div>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {scenario.contexts.map(context => (
                      <Card key={context.id} className="relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-primary/20" />
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base flex justify-between">
                            {context.name}
                            <span className="text-xs font-normal text-muted-foreground bg-muted px-2 py-1 rounded">
                              {formatCurrency(calculateAggregateMetrics([context], assumptions).totalDeliveryCost)}
                            </span>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                          
                          {/* Enrolment Slider + Input */}
                          <div className="space-y-3">
                            <div className="flex justify-between items-center">
                              <Label className="text-xs font-medium text-muted-foreground">Enrolment</Label>
                              <Input 
                                type="number" 
                                className="w-20 h-8 text-right font-mono"
                                value={context.enrolment}
                                onChange={(e) => updateScenarioContext(scenario.id, context.id, { enrolment: Number(e.target.value) })}
                              />
                            </div>
                            <Slider 
                              value={[context.enrolment]} 
                              min={0} max={500} step={1}
                              onValueChange={([val]) => updateScenarioContext(scenario.id, context.id, { enrolment: val })}
                            />
                          </div>

                          <Separator />

                          {/* Hours Sliders + Input */}
                          <div className="space-y-4">
                             <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <Label className="text-xs font-medium text-muted-foreground">Lecture Hours/Wk</Label>
                                  <Input 
                                    type="number" step="0.5"
                                    className="w-20 h-8 text-right font-mono"
                                    value={context.lectureHours}
                                    onChange={(e) => updateScenarioContext(scenario.id, context.id, { lectureHours: Number(e.target.value) })}
                                  />
                                </div>
                                <Slider 
                                  value={[context.lectureHours]} 
                                  min={0} max={10} step={0.5}
                                  onValueChange={([val]) => updateScenarioContext(scenario.id, context.id, { lectureHours: val })}
                                />
                             </div>

                             <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <Label className="text-xs font-medium text-muted-foreground">Tutorial Hours/Wk</Label>
                                  <Input 
                                    type="number" step="0.5"
                                    className="w-20 h-8 text-right font-mono"
                                    value={context.tutorialHours}
                                    onChange={(e) => updateScenarioContext(scenario.id, context.id, { tutorialHours: Number(e.target.value) })}
                                  />
                                </div>
                                <Slider 
                                  value={[context.tutorialHours]} 
                                  min={0} max={10} step={0.5}
                                  onValueChange={([val]) => updateScenarioContext(scenario.id, context.id, { tutorialHours: val })}
                                />
                             </div>

                             <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <Label className="text-xs font-medium text-muted-foreground">Lab Hours/Wk</Label>
                                  <Input 
                                    type="number" step="0.5"
                                    className="w-20 h-8 text-right font-mono"
                                    value={context.labHours}
                                    onChange={(e) => updateScenarioContext(scenario.id, context.id, { labHours: Number(e.target.value) })}
                                  />
                                </div>
                                <Slider 
                                  value={[context.labHours]} 
                                  min={0} max={10} step={0.5}
                                  onValueChange={([val]) => updateScenarioContext(scenario.id, context.id, { labHours: val })}
                                />
                             </div>
                          </div>
                          
                          <div className="pt-2 bg-muted/10 p-2 rounded text-xs text-muted-foreground flex gap-4">
                             <span>Runs: L:{Math.ceil(context.enrolment/assumptions.lectureCap)} T:{Math.ceil(context.enrolment/assumptions.tutorialCap)}</span>
                          </div>

                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </TabsContent>
              );
            })}
          </Tabs>
        )}
      </div>
    </Layout>
  );
}
