import React from "react";
import { useSustainability } from "@/lib/store";
import { Layout } from "@/components/Layout";
import { calculateAggregateMetrics } from "@/lib/calculations";
import { 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar, 
  ResponsiveContainer,
  Legend,
  Tooltip as RechartsTooltip
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default function ComparePage() {
  const { baseline, scenarios, assumptions } = useSustainability();
  
  const baselineMetrics = calculateAggregateMetrics(baseline, assumptions);
  
  const formatCurrency = (val: number) => {
     return new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(val);
  };
  
  const comparisons = [
    { name: "Baseline", metrics: baselineMetrics, color: "var(--color-primary)" },
    ...scenarios.map((s, i) => ({
      name: s.name,
      metrics: calculateAggregateMetrics(s.contexts, assumptions),
      color: s.color || `var(--color-chart-${(i % 4) + 2})`
    }))
  ];

  // Radar Data
  const radarData = [
    { subject: 'Financial', fullMark: 100 },
    { subject: 'Staffing', fullMark: 100 },
    { subject: 'Efficiency', fullMark: 100 },
  ];
  
  // Transform for Recharts
  // { subject: 'Financial', Baseline: 80, 'Scenario A': 90 }
  const transformedRadarData = radarData.map(dim => {
     const point: any = { subject: dim.subject, fullMark: 1 };
     comparisons.forEach(c => {
       const key = dim.subject.toLowerCase() as 'financial' | 'staffing' | 'efficiency';
       point[c.name] = Number((c.metrics.csiComponents[key] / 100).toFixed(2));
     });
     return point;
  });

  const renderDelta = (current: number, base: number, inverse: boolean = false) => {
    if (Math.abs(current - base) < 0.01) return <span className="text-muted-foreground">-</span>;
    const diff = current - base;
    const percent = (diff / base) * 100;
    
    const isPositiveGood = !inverse;
    const isGood = isPositiveGood ? diff > 0 : diff < 0;
    
    return (
      <Badge variant="outline" className={`${isGood ? 'text-emerald-600 border-emerald-200 bg-emerald-50' : 'text-rose-600 border-rose-200 bg-rose-50'}`}>
        {diff > 0 ? '+' : ''}{Math.round(percent)}%
      </Badge>
    );
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Compare Analysis</h1>
          <p className="text-muted-foreground mt-2">
            Side-by-side comparison of baseline vs scenarios.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
           <Card className="lg:col-span-2">
             <CardHeader>
               <CardTitle>Comparative Metrics</CardTitle>
             </CardHeader>
             <CardContent>
               <Table>
                 <TableHeader>
                   <TableRow>
                     <TableHead className="w-[150px]">Metric</TableHead>
                     {comparisons.map(c => (
                       <TableHead key={c.name} className="text-right">{c.name}</TableHead>
                     ))}
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                   <TableRow>
                     <TableCell className="font-medium">Total Cost (€)</TableCell>
                     {comparisons.map((c, i) => (
                       <TableCell key={c.name} className="text-right">
                         <div className="flex flex-col items-end gap-1">
                           <span>{formatCurrency(Math.round(c.metrics.totalDeliveryCost))}</span>
                           {i > 0 && renderDelta(c.metrics.totalDeliveryCost, baselineMetrics.totalDeliveryCost, true)}
                         </div>
                       </TableCell>
                     ))}
                   </TableRow>
                   <TableRow>
                     <TableCell className="font-medium">Staff Hours</TableCell>
                     {comparisons.map((c, i) => (
                       <TableCell key={c.name} className="text-right">
                          <div className="flex flex-col items-end gap-1">
                           <span>{Math.round(c.metrics.totalStaffHours)}</span>
                           {i > 0 && renderDelta(c.metrics.totalStaffHours, baselineMetrics.totalStaffHours, true)}
                         </div>
                       </TableCell>
                     ))}
                   </TableRow>
                   <TableRow>
                     <TableCell className="font-medium">Cost / Learner (€)</TableCell>
                     {comparisons.map((c, i) => (
                       <TableCell key={c.name} className="text-right">
                          <div className="flex flex-col items-end gap-1">
                           <span>{formatCurrency(Math.round(c.metrics.costPerLearner))}</span>
                           {i > 0 && renderDelta(c.metrics.costPerLearner, baselineMetrics.costPerLearner, true)}
                         </div>
                       </TableCell>
                     ))}
                   </TableRow>
                   <TableRow>
                     <TableCell className="font-medium">Break-even (Learners)</TableCell>
                     {comparisons.map((c, i) => (
                       <TableCell key={c.name} className="text-right">
                          <div className="flex flex-col items-end gap-1">
                           <span>{Math.ceil(c.metrics.breakEvenLearners)}</span>
                           {i > 0 && renderDelta(c.metrics.breakEvenLearners, baselineMetrics.breakEvenLearners, true)}
                         </div>
                       </TableCell>
                     ))}
                   </TableRow>
                   <TableRow className="bg-muted/30">
                     <TableCell className="font-bold">CSI Score (0-1)</TableCell>
                     {comparisons.map((c, i) => (
                       <TableCell key={c.name} className="text-right">
                          <div className="flex flex-col items-end gap-1">
                           <span className="font-bold text-lg">{(c.metrics.csiScore / 100).toFixed(2)}</span>
                           {i > 0 && renderDelta(c.metrics.csiScore, baselineMetrics.csiScore, false)}
                         </div>
                       </TableCell>
                     ))}
                   </TableRow>
                 </TableBody>
               </Table>
             </CardContent>
           </Card>

           <Card>
             <CardHeader>
               <CardTitle>CSI Component Radar (0-1)</CardTitle>
             </CardHeader>
             <CardContent>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={transformedRadarData}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="subject" />
                      <PolarRadiusAxis angle={30} domain={[0, 1]} />
                      {comparisons.map((c, i) => (
                        <Radar
                          key={c.name}
                          name={c.name}
                          dataKey={c.name}
                          stroke={c.color}
                          fill={c.color}
                          fillOpacity={0.1} // More transparent overlap
                        />
                      ))}
                      <Legend />
                      <RechartsTooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
             </CardContent>
           </Card>
        </div>
      </div>
    </Layout>
  );
}
