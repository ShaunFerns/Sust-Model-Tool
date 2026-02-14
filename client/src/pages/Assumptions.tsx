import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Layout } from "@/components/Layout";
import { useSustainability } from "@/lib/store";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { DEFAULT_ASSUMPTIONS } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { Info } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const assumptionsSchema = z.object({
  staffCostPerHour: z.coerce.number().min(0, "Must be positive"),
  onCostMultiplier: z.coerce.number().min(1, "Must be at least 1.0"),
  weeksPerTerm: z.coerce.number().min(1, "Must be at least 1"),
  lectureCap: z.coerce.number().min(1),
  tutorialCap: z.coerce.number().min(1),
  labCap: z.coerce.number().min(1),
  breakEvenMode: z.enum(['revenue', 'learners']),
  financialWeight: z.number().min(0).max(1),
  staffingWeight: z.number().min(0).max(1),
  efficiencyWeight: z.number().min(0).max(1),
  moduleCode: z.string().optional(),
  moduleTitle: z.string().optional(),
  programmeName: z.string().optional(),
});

type AssumptionsFormValues = z.infer<typeof assumptionsSchema>;

export default function AssumptionsPage() {
  const { assumptions, setAssumptions, resetToDefaults } = useSustainability();
  const { toast } = useToast();

  const form = useForm<AssumptionsFormValues>({
    resolver: zodResolver(assumptionsSchema),
    defaultValues: {
      staffCostPerHour: assumptions.staffCostPerHour,
      onCostMultiplier: assumptions.onCostMultiplier,
      weeksPerTerm: assumptions.weeksPerTerm,
      lectureCap: assumptions.lectureCap,
      tutorialCap: assumptions.tutorialCap,
      labCap: assumptions.labCap,
      breakEvenMode: assumptions.breakEvenMode,
      financialWeight: assumptions.csiWeights.financial,
      staffingWeight: assumptions.csiWeights.staffing,
      efficiencyWeight: assumptions.csiWeights.efficiency,
      moduleCode: assumptions.moduleCode || "",
      moduleTitle: assumptions.moduleTitle || "",
      programmeName: assumptions.programmeName || "",
    },
  });

  // Update form when context changes (e.g. reset)
  useEffect(() => {
    form.reset({
      staffCostPerHour: assumptions.staffCostPerHour,
      onCostMultiplier: assumptions.onCostMultiplier,
      weeksPerTerm: assumptions.weeksPerTerm,
      lectureCap: assumptions.lectureCap,
      tutorialCap: assumptions.tutorialCap,
      labCap: assumptions.labCap,
      breakEvenMode: assumptions.breakEvenMode,
      financialWeight: assumptions.csiWeights.financial,
      staffingWeight: assumptions.csiWeights.staffing,
      efficiencyWeight: assumptions.csiWeights.efficiency,
      moduleCode: assumptions.moduleCode || "",
      moduleTitle: assumptions.moduleTitle || "",
      programmeName: assumptions.programmeName || "",
    });
  }, [assumptions, form]);

  const handleWeightChange = (
    changedField: 'financialWeight' | 'staffingWeight' | 'efficiencyWeight',
    newValue: number
  ) => {
    const currentValues = form.getValues();
    const otherFields = [
      'financialWeight', 
      'staffingWeight', 
      'efficiencyWeight'
    ].filter(f => f !== changedField) as ('financialWeight' | 'staffingWeight' | 'efficiencyWeight')[];

    const targetSumOfOthers = 1 - newValue;
    const currentSumOfOthers = currentValues[otherFields[0]] + currentValues[otherFields[1]];

    // Avoid division by zero
    if (currentSumOfOthers === 0) {
      // Split evenly
      const split = targetSumOfOthers / 2;
      form.setValue(otherFields[0], split);
      form.setValue(otherFields[1], split);
    } else {
      // Proportional adjustment
      const ratio = targetSumOfOthers / currentSumOfOthers;
      form.setValue(otherFields[0], currentValues[otherFields[0]] * ratio);
      form.setValue(otherFields[1], currentValues[otherFields[1]] * ratio);
    }
    
    form.setValue(changedField, newValue);
  };

  const onSubmit = (data: AssumptionsFormValues) => {
    // Final normalization check (just in case of rounding errors)
    const sum = data.financialWeight + data.staffingWeight + data.efficiencyWeight;
    if (Math.abs(sum - 1) > 0.01) {
      // Normalize if slightly off
      data.financialWeight = data.financialWeight / sum;
      data.staffingWeight = data.staffingWeight / sum;
      data.efficiencyWeight = data.efficiencyWeight / sum;
    }

    setAssumptions({
      staffCostPerHour: data.staffCostPerHour,
      onCostMultiplier: data.onCostMultiplier,
      weeksPerTerm: data.weeksPerTerm,
      lectureCap: data.lectureCap,
      tutorialCap: data.tutorialCap,
      labCap: data.labCap,
      breakEvenMode: data.breakEvenMode,
      csiWeights: {
        financial: data.financialWeight,
        staffing: data.staffingWeight,
        efficiency: data.efficiencyWeight,
      },
      moduleCode: data.moduleCode,
      moduleTitle: data.moduleTitle,
      programmeName: data.programmeName,
    });
    toast({
      title: "Assumptions Updated",
      description: "All calculations have been refreshed with new defaults.",
    });
  };

  const handleReset = () => {
    resetToDefaults();
    toast({
      title: "Reset to Defaults",
      description: "Assumptions restored to system defaults.",
    });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Model Assumptions</h1>
          <p className="text-muted-foreground mt-2">
            Configure the global parameters that drive the sustainability calculations. 
            Changes here affect all scenarios immediately.
          </p>
        </div>

        <Separator />

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              {/* Module Metadata */}
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Module Metadata (Optional)</CardTitle>
                  <CardDescription>Included in reports and exports.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="moduleCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Module Code</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. CS101" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="moduleTitle"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Module Title</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Intro to Computing" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="programmeName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Programme Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. BSc Computer Science" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
              
              {/* Financial Parameters */}
              <Card>
                <CardHeader>
                  <CardTitle>Financial & Structural</CardTitle>
                  <CardDescription>Base costs and operational structures.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="staffCostPerHour"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Staff Cost per Hour (€)</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} />
                        </FormControl>
                        <FormDescription>Base hourly rate for academic delivery staff.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="onCostMultiplier"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>On-Cost Multiplier</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" {...field} />
                        </FormControl>
                        <FormDescription>Multiplier for overheads (e.g. 1.42 = 42% overhead).</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="weeksPerTerm"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Weeks per Term</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Teaching Caps */}
              <Card>
                <CardHeader>
                  <CardTitle>Capacity Limits</CardTitle>
                  <CardDescription>Default caps for calculating run counts.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="lectureCap"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Lecture Cap</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="tutorialCap"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tutorial Cap</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="labCap"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Lab Cap</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* CSI Weights */}
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>CSI Weighting (What influences the overall score?)</CardTitle>
                  <CardDescription>
                    Adjust how much influence each factor has on the final 0–1 CSI score. 
                    These weights always sum to 100%.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                  <div className="bg-muted/30 p-4 rounded-md text-sm text-muted-foreground mb-6">
                    <p className="flex gap-2 items-start">
                      <Info className="w-5 h-5 shrink-0 text-primary mt-0.5" />
                      <span>
                        Use these sliders to tune the model's sensitivity. For example, 
                        <strong> if "Structural Efficiency" is weighted higher, the index becomes more sensitive to class size, runs, and sharing patterns</strong>, 
                        meaning empty seats will penalize the score more heavily.
                      </span>
                    </p>
                  </div>

                  <FormField
                    control={form.control}
                    name="financialWeight"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex justify-between items-center mb-2">
                          <div className="flex items-center gap-2">
                            <FormLabel className="text-base">Viability Proximity</FormLabel>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Info className="w-4 h-4 text-muted-foreground cursor-help opacity-50 hover:opacity-100" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="max-w-xs">How closely the module covers its own costs. Higher weight rewards profitable modules more.</p>
                              </TooltipContent>
                            </Tooltip>
                          </div>
                          <span className="text-sm font-mono font-medium">{Math.round(field.value * 100)}%</span>
                        </div>
                        <FormControl>
                          <Slider 
                            min={0} max={1} step={0.01} 
                            value={[field.value]} 
                            onValueChange={(val) => handleWeightChange('financialWeight', val[0])} 
                          />
                        </FormControl>
                        <FormDescription>Influence of the Revenue-to-Cost ratio.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="staffingWeight"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex justify-between items-center mb-2">
                          <div className="flex items-center gap-2">
                            <FormLabel className="text-base">Workload Sustainability</FormLabel>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Info className="w-4 h-4 text-muted-foreground cursor-help opacity-50 hover:opacity-100" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="max-w-xs">Reflects the intensity of staff hours required per student. Higher weight penalizes high-contact models.</p>
                              </TooltipContent>
                            </Tooltip>
                          </div>
                          <span className="text-sm font-mono font-medium">{Math.round(field.value * 100)}%</span>
                        </div>
                        <FormControl>
                          <Slider 
                            min={0} max={1} step={0.01} 
                            value={[field.value]} 
                            onValueChange={(val) => handleWeightChange('staffingWeight', val[0])} 
                          />
                        </FormControl>
                        <FormDescription>Influence of Staff Hours per Learner.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="efficiencyWeight"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex justify-between items-center mb-2">
                          <div className="flex items-center gap-2">
                             <FormLabel className="text-base">Structural Efficiency</FormLabel>
                             <Tooltip>
                              <TooltipTrigger asChild>
                                <Info className="w-4 h-4 text-muted-foreground cursor-help opacity-50 hover:opacity-100" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="max-w-xs">Measures how well class sizes utilize the available capacity. Higher weight penalizes empty seats.</p>
                              </TooltipContent>
                            </Tooltip>
                          </div>
                          <span className="text-sm font-mono font-medium">{Math.round(field.value * 100)}%</span>
                        </div>
                        <FormControl>
                          <Slider 
                            min={0} max={1} step={0.01} 
                            value={[field.value]} 
                            onValueChange={(val) => handleWeightChange('efficiencyWeight', val[0])} 
                          />
                        </FormControl>
                        <FormDescription>Influence of group fill rates and utilization.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="flex justify-end pt-2">
                     <span className="text-xs text-muted-foreground">Total: 100%</span>
                  </div>
                </CardContent>
              </Card>

              {/* Settings */}
              <Card>
                <CardHeader>
                  <CardTitle>Calculation Settings</CardTitle>
                </CardHeader>
                <CardContent>
                  <FormField
                    control={form.control}
                    name="breakEvenMode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Break-even Calculation Mode</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="flex flex-col space-y-1"
                          >
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="learners" />
                              </FormControl>
                              <FormLabel className="font-normal">
                                Learners Required (Count)
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="revenue" />
                              </FormControl>
                              <FormLabel className="font-normal">
                                Revenue Required (€)
                              </FormLabel>
                            </FormItem>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </div>

            <div className="flex gap-4">
              <Button type="submit" size="lg">Save Assumptions</Button>
              <Button type="button" variant="outline" size="lg" onClick={handleReset}>Reset All</Button>
            </div>
          </form>
        </Form>
      </div>
    </Layout>
  );
}
