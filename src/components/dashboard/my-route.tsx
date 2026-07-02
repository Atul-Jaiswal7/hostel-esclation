"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { Loader2, MapPin, Clock, AlertTriangle, CheckCircle, Route, RefreshCw } from "lucide-react";
import { format } from "date-fns";

interface ScheduledStop {
  complaintId: string;
  hostelName: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  dueAt: Date | null;
  estimatedArrivalAt: Date;
  order: number;
}

interface RouteStatistics {
  totalStops: number;
  totalTravelMinutes: number;
  estimatedCompletionTime: Date | null;
  potentialBreaches: number;
}

export function MyRoute({ userId }: { userId: string }) {
  const [stops, setStops] = useState<ScheduledStop[]>([]);
  const [statistics, setStatistics] = useState<RouteStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [optimizing, setOptimizing] = useState(false);

  useEffect(() => {
    fetchRoute();
  }, [userId]);

  const fetchRoute = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/scheduling/optimize?teamMemberId=${userId}`);
      if (!res.ok) throw new Error("Failed to fetch route");
      
      const data = await res.json();
      setStops(data.stops || []);
      setStatistics(data.statistics || null);
    } catch (error) {
      console.error("Error fetching route:", error);
      toast({
        title: "Error",
        description: "Failed to load your route",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOptimize = async () => {
    try {
      setOptimizing(true);
      const res = await fetch("/api/scheduling/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamMemberId: userId }),
      });
      
      if (!res.ok) throw new Error("Failed to optimize route");
      
      const data = await res.json();
      setStops(data.stops || []);
      setStatistics(data.statistics || null);
      
      toast({
        title: "Route Optimized",
        description: `Optimized ${data.stops.length} stops with ${data.statistics?.totalTravelMinutes} min travel time`,
      });
    } catch (error) {
      console.error("Error optimizing route:", error);
      toast({
        title: "Error",
        description: "Failed to optimize route",
        variant: "destructive",
      });
    } finally {
      setOptimizing(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "CRITICAL": return "bg-red-500 text-white";
      case "HIGH": return "bg-orange-500 text-white";
      case "MEDIUM": return "bg-yellow-500 text-black";
      case "LOW": return "bg-green-500 text-white";
      default: return "bg-gray-500 text-white";
    }
  };

  const getSlaStatus = (dueAt: Date | null, estimatedArrival: Date) => {
    if (!dueAt) return null;
    if (estimatedArrival > dueAt) return "breached";
    const hoursUntilDue = (dueAt.getTime() - estimatedArrival.getTime()) / (1000 * 60 * 60);
    if (hoursUntilDue < 24) return "at-risk";
    return "on-track";
  };

  const getSlaStatusColor = (status: string | null) => {
    switch (status) {
      case "breached": return "text-red-600 bg-red-50";
      case "at-risk": return "text-yellow-600 bg-yellow-50";
      case "on-track": return "text-green-600 bg-green-50";
      default: return "text-gray-600 bg-gray-50";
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
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Route className="h-5 w-5" />
                My Optimized Route
              </CardTitle>
              <CardDescription>
                Today's scheduled stops based on priority and distance optimization
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={fetchRoute} disabled={loading}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button onClick={handleOptimize} disabled={optimizing}>
                {optimizing ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Route className="h-4 w-4 mr-2" />
                )}
                Re-optimize Route
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {statistics && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-900">{statistics.totalStops}</div>
                <div className="text-sm text-blue-700">Total Stops</div>
              </div>
              <div className="p-4 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-900">{statistics.totalTravelMinutes} min</div>
                <div className="text-sm text-purple-700">Travel Time</div>
              </div>
              <div className="p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-900">
                  {statistics.estimatedCompletionTime 
                    ? format(statistics.estimatedCompletionTime, "HH:mm")
                    : "--:--"}
                </div>
                <div className="text-sm text-green-700">Est. Completion</div>
              </div>
              <div className="p-4 bg-red-50 rounded-lg">
                <div className="text-2xl font-bold text-red-900">{statistics.potentialBreaches}</div>
                <div className="text-sm text-red-700">Potential SLA Breaches</div>
              </div>
            </div>
          )}

          {stops.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Route className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No scheduled stops found</p>
              <p className="text-sm mt-2">Click "Re-optimize Route" to generate a schedule from your open complaints</p>
            </div>
          ) : (
            <div className="space-y-3">
              {stops.map((stop, index) => {
                const slaStatus = getSlaStatus(stop.dueAt, stop.estimatedArrivalAt);
                return (
                  <div
                    key={stop.complaintId}
                    className="flex items-center gap-4 p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 text-blue-900 font-bold">
                      {index + 1}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <MapPin className="h-4 w-4 text-gray-500" />
                        <span className="font-semibold">{stop.hostelName}</span>
                        <Badge className={getPriorityColor(stop.priority)}>{stop.priority}</Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          <span>ETA: {format(stop.estimatedArrivalAt, "HH:mm")}</span>
                        </div>
                        {stop.dueAt && (
                          <div className="flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            <span>Due: {format(stop.dueAt, "HH:mm")}</span>
                          </div>
                        )}
                        {slaStatus && (
                          <Badge variant="outline" className={getSlaStatusColor(slaStatus)}>
                            {slaStatus}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Mark Arrived
                      </Button>
                      <Button variant="outline" size="sm">
                        View Details
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Route Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm text-gray-600">
            <p>• This route is optimized using a weighted algorithm that considers priority, travel distance, and urgency.</p>
            <p>• Click "Re-optimize Route" whenever new complaints are assigned or priorities change.</p>
            <p>• The algorithm uses the Weighted Nearest Neighbor heuristic for fast optimization.</p>
            <p>• For large routes (&gt;20 stops), consider using a dedicated TSP solver for better results.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
