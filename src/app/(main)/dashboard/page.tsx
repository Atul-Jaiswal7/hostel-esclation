"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/hooks/useAuth"
import { AlertTriangle, Clock, TrendingDown } from "lucide-react"

type DashboardMetric = { label: string; value: number }
type DashboardPayload = {
  myComplaints: unknown[]
  followedComplaints: unknown[]
  assignedComplaints: unknown[]
  escalatedComplaints: unknown[]
  pendingComplaints: unknown[]
  priorityDistribution: DashboardMetric[]
  systemAnalytics: DashboardMetric[]
  complaintTrends: DashboardMetric[]
}

export default function DashboardPage() {
  const { role } = useAuth()
  const [dashboard, setDashboard] = React.useState<DashboardPayload | null>(null)

  React.useEffect(() => {
    fetch("/api/dashboard", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => setDashboard(data.dashboard))
      .catch(() => setDashboard(null))
  }, [])

  const cards =
    role === "student"
      ? [
          { title: "My complaints", value: dashboard?.myComplaints.length || 0 },
          { title: "Followed complaints", value: dashboard?.followedComplaints.length || 0 },
        ]
      : role === "supervisor"
      ? [
          { title: "Assigned complaints", value: dashboard?.assignedComplaints.length || 0 },
          { title: "Escalated complaints", value: dashboard?.escalatedComplaints.length || 0 },
        ]
      : role === "hostel_office"
      ? [
          { title: "Pending complaints", value: dashboard?.pendingComplaints.length || 0 },
          { title: "Escalations", value: dashboard?.escalatedComplaints.length || 0 },
        ]
      : [
          { title: "Total complaints", value: dashboard?.systemAnalytics[0]?.value || 0 },
          { title: "Open complaints", value: dashboard?.systemAnalytics[1]?.value || 0 },
        ]

  // Extract SLA metrics from system analytics
  const slaBreaches = dashboard?.systemAnalytics.find(m => m.label === "SLA Breaches")?.value || 0
  const slaAtRisk = dashboard?.systemAnalytics.find(m => m.label === "SLA At Risk")?.value || 0
  const travelTimeSaved = dashboard?.systemAnalytics.find(m => m.label === "Travel Time Saved (min)")?.value || 0

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.title}>
            <CardHeader>
              <CardTitle>{card.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold">{card.value}</div>
            </CardContent>
          </Card>
        ))}
        {role === "admin" && (
          <>
            <Card className="border-red-200 bg-red-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-red-900">
                  <AlertTriangle className="h-5 w-5" />
                  SLA Breaches
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-semibold text-red-900">{slaBreaches}</div>
              </CardContent>
            </Card>
            <Card className="border-yellow-200 bg-yellow-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-yellow-900">
                  <Clock className="h-5 w-5" />
                  SLA At Risk
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-semibold text-yellow-900">{slaAtRisk}</div>
              </CardContent>
            </Card>
            <Card className="border-green-200 bg-green-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-900">
                  <TrendingDown className="h-5 w-5" />
                  Time Saved
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-semibold text-green-900">{travelTimeSaved} min</div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Priority Distribution</CardTitle>
            <CardDescription>Suggested workload by priority band.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(dashboard?.priorityDistribution || []).map((item) => (
              <div key={item.label} className="flex items-center justify-between text-sm">
                <span>{item.label}</span>
                <span className="font-medium">{item.value}</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Complaint Trends</CardTitle>
            <CardDescription>Status-wise complaint counts.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(dashboard?.complaintTrends || []).map((item) => (
              <div key={item.label} className="flex items-center justify-between text-sm">
                <span>{item.label}</span>
                <span className="font-medium">{item.value}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
