import React, { useRef } from "react";
import { useSustainability } from "@/lib/store";
import { Layout } from "@/components/Layout";
import { calculateAggregateMetrics } from "@/lib/calculations";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileDown, FileJson, FileSpreadsheet } from "lucide-react";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function ExportPage() {
  const { assumptions, baseline, scenarios } = useSustainability();

  const handleExportJSON = () => {
    const data = {
      timestamp: new Date().toISOString(),
      assumptions,
      baseline,
      scenarios
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    saveAs(blob, `sustainability-model-${new Date().toISOString().split('T')[0]}.json`);
  };

  const handleExportCSV = () => {
    // Flatten data for CSV
    // Simple implementation: Just export scenario comparisons
    const headers = ["Scenario", "Total Cost", "Staff Hours", "Cost Per Learner", "Break Even", "CSI Score"];
    
    const baselineMetrics = calculateAggregateMetrics(baseline, assumptions);
    const rows = [
      ["Baseline", baselineMetrics.totalDeliveryCost, baselineMetrics.totalStaffHours, baselineMetrics.costPerLearner, baselineMetrics.breakEvenLearners, (baselineMetrics.csiScore/100).toFixed(2)],
      ...scenarios.map(s => {
        const m = calculateAggregateMetrics(s.contexts, assumptions);
        return [s.name, m.totalDeliveryCost, m.totalStaffHours, m.costPerLearner, m.breakEvenLearners, (m.csiScore/100).toFixed(2)];
      })
    ];

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8" });
    saveAs(blob, `sustainability-report-${new Date().toISOString().split('T')[0]}.csv`);
  };

  const formatCurrency = (val: number) => {
     return new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(val);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    
    // Title
    doc.setFontSize(20);
    doc.setTextColor(40, 40, 40);
    doc.text("Module Sustainability Report", 14, 22);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 30);

    if (assumptions.moduleCode || assumptions.moduleTitle) {
      doc.setFontSize(12);
      doc.setTextColor(0);
      doc.text(`${assumptions.moduleCode || ''} ${assumptions.moduleTitle || ''}`, 14, 38);
      if (assumptions.programmeName) {
        doc.setFontSize(10);
        doc.setTextColor(80);
        doc.text(assumptions.programmeName, 14, 43);
      }
    }
    
    // Assumptions Section
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text("1. Key Assumptions", 14, 55);
    
    autoTable(doc, {
      startY: 60,
      head: [['Parameter', 'Value']],
      body: [
        ['Staff Cost / Hour', formatCurrency(assumptions.staffCostPerHour)],
        ['On-Cost Multiplier', assumptions.onCostMultiplier],
        ['Weeks Per Term', assumptions.weeksPerTerm],
        ['Lecture Cap', assumptions.lectureCap],
        ['Tutorial Cap', assumptions.tutorialCap],
        ['Lab Cap', assumptions.labCap],
      ],
      theme: 'grid',
      headStyles: { fillColor: [41, 128, 185] },
    });

    // Baseline Section
    const finalY = (doc as any).lastAutoTable.finalY || 60;
    doc.text("2. Baseline Contexts", 14, finalY + 15);
    
    const baselineRows = baseline.map(c => [
      c.name, 
      c.enrolment, 
      `${c.lectureHours}/${c.tutorialHours}/${c.labHours}`,
      formatCurrency(c.revenuePerLearner)
    ]);

    autoTable(doc, {
      startY: finalY + 20,
      head: [['Context Name', 'Enrolment', 'Hrs (L/T/L)', 'Rev/Learner']],
      body: baselineRows,
      theme: 'grid',
      headStyles: { fillColor: [52, 73, 94] },
    });

    // Scenarios Comparison
    const finalY2 = (doc as any).lastAutoTable.finalY || 100;
    doc.text("3. Scenario Comparison", 14, finalY2 + 15);

    const baselineMetrics = calculateAggregateMetrics(baseline, assumptions);
    const comparisonRows = [
      ["Baseline", 
       formatCurrency(Math.round(baselineMetrics.totalDeliveryCost)), 
       Math.round(baselineMetrics.totalStaffHours), 
       formatCurrency(Math.round(baselineMetrics.costPerLearner)),
       (baselineMetrics.csiScore / 100).toFixed(2)
      ],
      ...scenarios.map(s => {
        const m = calculateAggregateMetrics(s.contexts, assumptions);
        return [
          s.name,
          formatCurrency(Math.round(m.totalDeliveryCost)),
          Math.round(m.totalStaffHours),
          formatCurrency(Math.round(m.costPerLearner)),
          (m.csiScore / 100).toFixed(2)
        ];
      })
    ];

    autoTable(doc, {
      startY: finalY2 + 20,
      head: [['Scenario', 'Total Cost', 'Staff Hours', 'Cost/Learner', 'CSI (0-1)']],
      body: comparisonRows,
      theme: 'striped',
      headStyles: { fillColor: [46, 204, 113] },
    });

    // Calculation Appendix
    doc.addPage();
    doc.setFontSize(14);
    doc.text("Appendix: Calculation Methodology", 14, 22);
    doc.setFontSize(10);
    const methodologyText = `
    This report was generated using the Sustainability Modelling Tool.
    
    Core Calculations:
    1. Runs: Calculated as CEIL(Enrolment / Cap). Soft caps allow 10% overflow.
    2. Staff Hours: (Weekly Hours * Weeks * Runs). Shared delivery reduces effective hours.
    3. Delivery Cost: Total Staff Hours * Hourly Rate * On-Cost Multiplier.
    4. CSI Score (0-1): Weighted index of Financial Viability, Staffing Efficiency, and Group Fill Rate.
       Higher scores indicate stronger sustainability.
    
    Disclaimer:
    This model provides estimates based on input assumptions. Actual costs may vary.
    `;
    
    doc.setFont("helvetica", "italic");
    doc.text(methodologyText, 14, 35);

    doc.save("sustainability-report.pdf");
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Export & Report</h1>
          <p className="text-muted-foreground mt-2">
            Download your model data and generated reports.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileDown className="w-5 h-5 text-primary" />
                PDF Report
              </CardTitle>
              <CardDescription>
                Comprehensive report including assumptions, baseline data, and scenario comparisons.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" onClick={handleExportPDF}>Download PDF Report</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                CSV Export
              </CardTitle>
              <CardDescription>
                Raw data export suitable for Excel or external analysis.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full" onClick={handleExportCSV}>Download CSV</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileJson className="w-5 h-5 text-amber-600" />
                JSON Data
              </CardTitle>
              <CardDescription>
                Full application state backup. Can be used to restore this session (future feature).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full" onClick={handleExportJSON}>Download JSON</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
