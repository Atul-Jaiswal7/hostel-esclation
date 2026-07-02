"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { Loader2, Save } from "lucide-react";
import type { SlaSettings, SchedulingWeights } from "@/types";

export function SlaSettings() {
  const [slaSettings, setSlaSettings] = useState<SlaSettings>({
    LOW: 168,
    MEDIUM: 72,
    HIGH: 24,
    CRITICAL: 4,
  });
  const [schedulingWeights, setSchedulingWeights] = useState<SchedulingWeights>({
    priority: 10,
    travel: 1,
    urgency: 5,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      
      const [slaRes, weightsRes] = await Promise.all([
        fetch("/api/settings/sla"),
        fetch("/api/settings/scheduling-weights"),
      ]);

      if (slaRes.ok) {
        const slaData = await slaRes.json();
        setSlaSettings(slaData.slaHours || slaSettings);
      }

      if (weightsRes.ok) {
        const weightsData = await weightsRes.json();
        setSchedulingWeights(weightsData.schedulingWeights || schedulingWeights);
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
      toast({
        title: "Error",
        description: "Failed to load settings",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      
      await Promise.all([
        fetch("/api/settings/sla", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slaHours: slaSettings }),
        }),
        fetch("/api/settings/scheduling-weights", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ schedulingWeights }),
        }),
      ]);

      toast({
        title: "Success",
        description: "Settings saved successfully",
      });
    } catch (error) {
      console.error("Error saving settings:", error);
      toast({
        title: "Error",
        description: "Failed to save settings",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>SLA Settings</CardTitle>
          <CardDescription>
            Configure target resolution times (in hours) for each priority level
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="critical">Critical (hours)</Label>
              <Input
                id="critical"
                type="number"
                min="1"
                value={slaSettings.CRITICAL}
                onChange={(e) =>
                  setSlaSettings({ ...slaSettings, CRITICAL: parseInt(e.target.value) || 4 })
                }
              />
              <p className="text-xs text-gray-500">Default: 4 hours</p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="high">High (hours)</Label>
              <Input
                id="high"
                type="number"
                min="1"
                value={slaSettings.HIGH}
                onChange={(e) =>
                  setSlaSettings({ ...slaSettings, HIGH: parseInt(e.target.value) || 24 })
                }
              />
              <p className="text-xs text-gray-500">Default: 24 hours</p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="medium">Medium (hours)</Label>
              <Input
                id="medium"
                type="number"
                min="1"
                value={slaSettings.MEDIUM}
                onChange={(e) =>
                  setSlaSettings({ ...slaSettings, MEDIUM: parseInt(e.target.value) || 72 })
                }
              />
              <p className="text-xs text-gray-500">Default: 72 hours (3 days)</p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="low">Low (hours)</Label>
              <Input
                id="low"
                type="number"
                min="1"
                value={slaSettings.LOW}
                onChange={(e) =>
                  setSlaSettings({ ...slaSettings, LOW: parseInt(e.target.value) || 168 })
                }
              />
              <p className="text-xs text-gray-500">Default: 168 hours (7 days)</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Scheduling Weights</CardTitle>
          <CardDescription>
            Tune the optimization algorithm by adjusting weights for priority, travel time, and urgency
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="priority-weight">Priority Weight</Label>
              <Input
                id="priority-weight"
                type="number"
                min="0"
                step="1"
                value={schedulingWeights.priority}
                onChange={(e) =>
                  setSchedulingWeights({ ...schedulingWeights, priority: parseInt(e.target.value) || 10 })
                }
              />
              <p className="text-xs text-gray-500">Higher = prioritize urgent complaints</p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="travel-weight">Travel Weight</Label>
              <Input
                id="travel-weight"
                type="number"
                min="0"
                step="0.5"
                value={schedulingWeights.travel}
                onChange={(e) =>
                  setSchedulingWeights({ ...schedulingWeights, travel: parseFloat(e.target.value) || 1 })
                }
              />
              <p className="text-xs text-gray-500">Higher = minimize travel distance</p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="urgency-weight">Urgency Weight</Label>
              <Input
                id="urgency-weight"
                type="number"
                min="0"
                step="1"
                value={schedulingWeights.urgency}
                onChange={(e) =>
                  setSchedulingWeights({ ...schedulingWeights, urgency: parseInt(e.target.value) || 5 })
                }
              />
              <p className="text-xs text-gray-500">Higher = prioritize near-due complaints</p>
            </div>
          </div>
          
          <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
            <p className="text-sm text-blue-800">
              💡 <strong>How it works:</strong> The optimization algorithm scores each potential next stop using:
              <br />
              <code>score = (priority × priority_weight) - (travel_minutes × travel_weight) - (hours_until_due × urgency_weight)</code>
              <br />
              Higher scores are visited first. Adjust weights to balance efficiency vs. urgency.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          Save Settings
        </Button>
      </div>
    </div>
  );
}
