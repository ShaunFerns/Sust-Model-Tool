import React, { useState } from "react";
import { useSustainability } from "@/lib/store";
import { Layout } from "@/components/Layout";
import { calculateContextMetrics } from "@/lib/calculations";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Trash2, Plus, Pencil, Info } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { DeliveryContext } from "@/lib/types";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export default function BaselinePage() {
  const { baseline, assumptions, addBaselineContext, updateBaselineContext, removeBaselineContext } = useSustainability();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<DeliveryContext>>({});

  const handleAddNew = () => {
    setEditingId(null);
    setFormData({
      name: "New Context",
      enrolment: 20,
      lectureHours: 2,
      tutorialHours: 1,
      labHours: 2,
      labCapType: 'hard',
      aggregationEnabled: true,
      sharedDeliveryPercent: 0,
      localOnlyConstraint: false,
      revenuePerLearner: 660
    });
    setIsDialogOpen(true);
  };

  const handleEdit = (context: DeliveryContext) => {
    setEditingId(context.id);
    setFormData({ ...context });
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (editingId) {
      updateBaselineContext(editingId, formData);
    } else {
      addBaselineContext({
        id: uuidv4(),
        ...formData
      } as DeliveryContext);
    }
    setIsDialogOpen(false);
  };

  const formatCurrency = (val: number) => {
     return new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(val);
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Baseline Delivery</h1>
            <p className="text-muted-foreground mt-2">
              Define the current delivery structure. You can add multiple contexts (e.g., Full-time, Part-time, Distance) 
              that make up the module or programme.
            </p>
          </div>
          <Button onClick={handleAddNew} className="gap-2">
            <Plus className="w-4 h-4" /> Add Context
          </Button>
        </div>

        <div className="bg-card rounded-lg border border-border shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="w-[200px]">Context Name</TableHead>
                <TableHead className="text-right">Enrolment</TableHead>
                <TableHead className="text-right">Hours/Wk (L/T/L)</TableHead>
                <TableHead className="text-right">Runs (L/T/L)</TableHead>
                <TableHead className="text-right">Total Staff Hrs</TableHead>
                <TableHead className="text-right">Cost</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {baseline.map((context) => {
                const metrics = calculateContextMetrics(context, assumptions);
                return (
                  <TableRow key={context.id}>
                    <TableCell className="font-medium">
                      {context.name}
                      {context.localOnlyConstraint && (
                         <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800">
                           Local
                         </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{context.enrolment}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {context.lectureHours} / {context.tutorialHours} / {context.labHours}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {metrics.runsPerComponent.lectures} / {metrics.runsPerComponent.tutorials} / {metrics.runsPerComponent.labs}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{Math.round(metrics.totalStaffHours)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCurrency(metrics.totalDeliveryCost)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(context)}>
                          <Pencil className="w-4 h-4 text-muted-foreground" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => removeBaselineContext(context.id)} disabled={baseline.length <= 1}>
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* Edit Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Context" : "Add Delivery Context"}</DialogTitle>
            </DialogHeader>
            
            <TooltipProvider>
            <div className="grid grid-cols-2 gap-6 py-4">
              <div className="col-span-2">
                <Label>Context Name</Label>
                <Input 
                  value={formData.name || ''} 
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  placeholder="e.g. Full Time - Year 1"
                />
              </div>

              <div>
                <Label>Enrolment</Label>
                <Input 
                  type="number"
                  value={formData.enrolment} 
                  onChange={e => setFormData({...formData, enrolment: Number(e.target.value)})}
                />
              </div>

              <div>
                <Label>Revenue Per Learner (€)</Label>
                <Input 
                  type="number"
                  value={formData.revenuePerLearner} 
                  onChange={e => setFormData({...formData, revenuePerLearner: Number(e.target.value)})}
                />
              </div>

              <div className="col-span-2 space-y-4 border rounded-md p-4 bg-muted/20">
                <Label className="text-base font-semibold">Weekly Delivery Hours</Label>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Lecture Hours</Label>
                    <Input 
                      type="number" step="0.5"
                      value={formData.lectureHours} 
                      onChange={e => setFormData({...formData, lectureHours: Number(e.target.value)})}
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Tutorial Hours</Label>
                    <Input 
                      type="number" step="0.5"
                      value={formData.tutorialHours} 
                      onChange={e => setFormData({...formData, tutorialHours: Number(e.target.value)})}
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Lab Hours</Label>
                    <Input 
                      type="number" step="0.5"
                      value={formData.labHours} 
                      onChange={e => setFormData({...formData, labHours: Number(e.target.value)})}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 mb-2">
                  <Label>Lab Cap Type</Label>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="w-4 h-4 text-muted-foreground cursor-help opacity-50 hover:opacity-100" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">Determines strictness of splitting classes. 'Hard' strictly enforces the cap. 'Soft' allows 10% overflow before splitting.</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <Select 
                  value={formData.labCapType} 
                  onValueChange={(val: 'hard' | 'soft') => setFormData({...formData, labCapType: val})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hard">Hard Cap (Strict split)</SelectItem>
                    <SelectItem value="soft">Soft Cap (Allow 10% flex)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 mb-2">
                   <Label>Shared Delivery %</Label>
                   <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="w-4 h-4 text-muted-foreground cursor-help opacity-50 hover:opacity-100" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">Percentage of delivery that is shared with other programmes or modules, reducing the direct staffing cost for this context.</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <div className="flex gap-2 items-center">
                  <Input 
                    type="number"
                    value={formData.sharedDeliveryPercent} 
                    onChange={e => setFormData({...formData, sharedDeliveryPercent: Number(e.target.value)})}
                  />
                  <span className="text-muted-foreground">%</span>
                </div>
              </div>

              <div className="col-span-2 flex items-center gap-8 pt-2">
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="aggregation"
                    checked={formData.aggregationEnabled}
                    onCheckedChange={(checked) => setFormData({...formData, aggregationEnabled: checked})}
                  />
                  <div className="flex items-center gap-2">
                    <Label htmlFor="aggregation">Allow Aggregation</Label>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="w-4 h-4 text-muted-foreground cursor-help opacity-50 hover:opacity-100" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">If enabled, students from this context can be combined with others for large group teaching (Lectures) up to the cap.</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="local"
                    checked={formData.localOnlyConstraint}
                    onCheckedChange={(checked) => setFormData({...formData, localOnlyConstraint: checked})}
                  />
                  <div className="flex items-center gap-2">
                    <Label htmlFor="local">Local Only</Label>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="w-4 h-4 text-muted-foreground cursor-help opacity-50 hover:opacity-100" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">Restricts this context to local resources only, preventing it from sharing delivery with global contexts.</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              </div>
            </div>
            </TooltipProvider>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSave}>Save Context</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
