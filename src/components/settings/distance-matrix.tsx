"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";
import { Loader2, Save, RefreshCw } from "lucide-react";

interface HostelDistance {
  id: string;
  hostelA: string;
  hostelB: string;
  distanceKm: number;
  avgTravelMinutes?: number | null;
}

export function DistanceMatrix() {
  const [hostels, setHostels] = useState<string[]>([]);
  const [distances, setDistances] = useState<HostelDistance[]>([]);
  const [matrix, setMatrix] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch hostels from settings
      const hostelsRes = await fetch("/api/settings");
      const hostelsData = await hostelsRes.json();
      setHostels(hostelsData.hostels || ["Hostel A", "Hostel B", "Hostel C", "Hostel D"]);

      // Fetch distances
      const distancesRes = await fetch("/api/hostel-distances");
      const distancesData = await distancesRes.json();
      setDistances(distancesData.distances || []);

      // Build matrix
      const newMatrix: Record<string, number> = {};
      for (const dist of distancesData.distances || []) {
        const key = `${dist.hostelA}_${dist.hostelB}`;
        newMatrix[key] = dist.distanceKm;
      }
      setMatrix(newMatrix);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({
        title: "Error",
        description: "Failed to load hostel distances",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getDistance = (hostelA: string, hostelB: string): number => {
    if (hostelA === hostelB) return 0;
    const key1 = `${hostelA}_${hostelB}`;
    const key2 = `${hostelB}_${hostelA}`;
    return matrix[key1] || matrix[key2] || 0;
  };

  const setDistance = (hostelA: string, hostelB: string, value: number) => {
    if (hostelA === hostelB) return;
    const key = `${hostelA}_${hostelB}`;
    setMatrix((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      
      const updates: Array<{ hostelA: string; hostelB: string; distanceKm: number }> = [];
      
      for (let i = 0; i < hostels.length; i++) {
        for (let j = i + 1; j < hostels.length; j++) {
          const hostelA = hostels[i];
          const hostelB = hostels[j];
          const distance = getDistance(hostelA, hostelB);
          
          if (distance > 0) {
            updates.push({ hostelA, hostelB, distanceKm: distance });
          }
        }
      }

      // Save each distance
      for (const update of updates) {
        await fetch("/api/hostel-distances", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(update),
        });
      }

      toast({
        title: "Success",
        description: "Hostel distances saved successfully",
      });
      
      await fetchData();
    } catch (error) {
      console.error("Error saving distances:", error);
      toast({
        title: "Error",
        description: "Failed to save hostel distances",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const isComplete = () => {
    for (let i = 0; i < hostels.length; i++) {
      for (let j = i + 1; j < hostels.length; j++) {
        if (getDistance(hostels[i], hostels[j]) === 0) {
          return false;
        }
      }
    }
    return true;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Hostel Distance Matrix</CardTitle>
            <CardDescription>
              Configure distances between hostels for route optimization
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={fetchData} disabled={loading}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={handleSave} disabled={saving || !isComplete()}>
              {saving ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {!isComplete() && (
          <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
            <p className="text-sm text-yellow-800">
              ⚠️ Please fill in all distances before saving. Diagonal cells are disabled (distance to self is 0).
            </p>
          </div>
        )}
        
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[120px]">From / To</TableHead>
                {hostels.map((hostel) => (
                  <TableHead key={hostel} className="min-w-[100px] text-center">
                    {hostel}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {hostels.map((rowHostel) => (
                <TableRow key={rowHostel}>
                  <TableCell className="font-medium">{rowHostel}</TableCell>
                  {hostels.map((colHostel) => (
                    <TableCell key={colHostel} className="p-2">
                      {rowHostel === colHostel ? (
                        <div className="text-center text-gray-400">-</div>
                      ) : (
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          value={getDistance(rowHostel, colHostel) || ""}
                          onChange={(e) =>
                            setDistance(rowHostel, colHostel, parseFloat(e.target.value) || 0)
                          }
                          className="text-center"
                          placeholder="0"
                        />
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        
        <div className="mt-4 text-sm text-gray-600">
          <p>💡 Enter distance in kilometers between each pair of hostels. The system will automatically calculate travel time (default: 12 minutes per km).</p>
        </div>
      </CardContent>
    </Card>
  );
}
