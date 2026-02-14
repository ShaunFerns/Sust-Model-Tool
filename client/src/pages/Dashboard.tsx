import React from "react";
import { useSustainability } from "@/lib/store";
import { Layout } from "@/components/Layout";
import { MetricCard } from "@/components/MetricCard";
import { calculateAggregateMetrics } from "@/lib/calculations";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  Cell
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Euro, Clock, Target } from "lucide-react";

export default function DashboardPage() {
  const { baseline, assumptions, scenarios } = useSustainability();
  
  const baselineMetrics = calculateAggregateMetrics(baseline, assumptions);
  const formatCurrency = (val: number) => {
     return new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(val);
  };
  
  // Prepare chart data (Baseline + Top 3 Scenarios)
  const chartData = [
    {
      name: "Baseline",
      cost: baselineMetrics.totalDeliveryCost,
      hours: baselineMetrics.totalStaffHours,
      csi: baselineMetrics.csiScore / 100, // CSI 0-1
      fill: "var(--color-primary)"
    },
    ...scenarios.map((s, i) => {
      const m = calculateAggregateMetrics(s.contexts, assumptions);
      return {
        name: s.name,
        cost: m.totalDeliveryCost,
        hours: m.totalStaffHours,
        csi: m.csiScore / 100, // CSI 0-1
        fill: s.color || `var(--color-chart-${(i % 4) + 2})`
      };
    })
  ];

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-2">
            Executive summary of module sustainability performance.
          </p>
        </div>

        {/* Top Level Metrics (Baseline) */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Total Delivery Cost"
            value={formatCurrency(Math.round(baselineMetrics.totalDeliveryCost))}
            icon={<Euro className="h-4 w-4" />}
            subtext="Baseline / Term"
          />
          <MetricCard
            title="Staff Hours"
            value={Math.round(baselineMetrics.totalStaffHours)}
            icon={<Clock className="h-4 w-4" />}
            subtext="Total Hours / Term"
          />
          <MetricCard
            title="Cost Per Learner"
            value={formatCurrency(Math.round(baselineMetrics.costPerLearner))}
            icon={<Users className="h-4 w-4" />}
            subtext="Average"
          />
          <MetricCard
            title="Sustainability Index"
            value={(baselineMetrics.csiScore / 100).toFixed(2)} // 0-1 scale
            icon={<Target className="h-4 w-4" />}
            subtext="Target: > 0.75"
            trend={baselineMetrics.csiScore > 75 ? 5 : -5}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>Scenario Comparison: Delivery Cost</CardTitle>
            </CardHeader>
            <CardContent className="pl-2">
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      stroke="#888888" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                    />
                    <YAxis
                      stroke="#888888"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => `€${(value/1000).toFixed(0)}k`}
                    />
                    <Tooltip 
                      cursor={{ fill: 'transparent' }}
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    />
                    <Bar dataKey="cost" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>CSI Performance (0-1 Scale)</CardTitle>
            </CardHeader>
            <CardContent>
               <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" domain={[0, 1]} hide />
                    <YAxis 
                      dataKey="name" 
                      type="category" 
                      width={100} 
                      tick={{fontSize: 12}} 
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip cursor={{fill: 'transparent'}} formatter={(val: number) => val.toFixed(2)} />
                    <Bar dataKey="csi" radius={[0, 4, 4, 0]} barSize={32}>
                       {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="text-center text-xs text-muted-foreground mt-2">
                Higher is better (Indicating stronger sustainability profile)
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
