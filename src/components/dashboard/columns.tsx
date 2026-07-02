"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { MoreHorizontal } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { Escalation } from "@/types"
import { format } from "date-fns"

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "CRITICAL": return "bg-red-500 text-white hover:bg-red-600"
    case "HIGH": return "bg-orange-500 text-white hover:bg-orange-600"
    case "MEDIUM": return "bg-yellow-500 text-black hover:bg-yellow-600"
    case "LOW": return "bg-green-500 text-white hover:bg-green-600"
    default: return "bg-gray-500 text-white hover:bg-gray-600"
  }
}

const getSlaStatusColor = (slaStatus: string | null | undefined) => {
  switch (slaStatus) {
    case "breached": return "bg-red-100 text-red-800 border-red-300"
    case "at-risk": return "bg-yellow-100 text-yellow-800 border-yellow-300"
    case "on-track": return "bg-green-100 text-green-800 border-green-300"
    default: return "bg-gray-100 text-gray-800 border-gray-300"
  }
}

export const columns = ({
  onViewDetails,
  onUpdateStatus,
  onAssignTeamMember,
  onFollow,
}: {
  onViewDetails: (escalation: Escalation) => void
  onUpdateStatus: (escalation: Escalation) => void
  onAssignTeamMember: (escalation: Escalation) => void
  onFollow: (escalation: Escalation) => void
}): ColumnDef<Escalation>[] => [
  { accessorKey: "title", header: "Title" },
  { accessorKey: "hostelName", header: "Hostel" },
  { accessorKey: "department", header: "Category" },
  {
    accessorKey: "priority",
    header: "Priority",
    cell: ({ row }) => (
      <Badge className={getPriorityColor(row.original.priority)}>
        {row.original.priority}
      </Badge>
    ),
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id))
    },
  },
  {
    accessorKey: "slaStatus",
    header: "SLA Status",
    cell: ({ row }) => {
      const slaStatus = row.original.slaStatus
      if (!slaStatus) return <span className="text-gray-400">-</span>
      return (
        <Badge variant="outline" className={getSlaStatusColor(slaStatus)}>
          {slaStatus.replace("-", " ")}
        </Badge>
      )
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id))
    },
  },
  {
    accessorKey: "dueAt",
    header: "Due Date",
    cell: ({ row }) => {
      const dueAt = row.original.dueAt
      if (!dueAt) return <span className="text-gray-400">-</span>
      return format(dueAt, "MMM d, HH:mm")
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <Badge>{row.original.status}</Badge>,
  },
  {
    accessorKey: "followerCount",
    header: "Followers",
  },
  {
    accessorKey: "startDate",
    header: "Created",
    cell: ({ row }) => format(row.original.startDate, "P"),
  },
  {
    accessorKey: "assignedTeamMemberEmail",
    header: "Assigned Team Member",
    cell: ({ row }) => row.original.assignedTeamMemberEmail || "Unassigned",
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const escalation = row.original
      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => onViewDetails(escalation)}>View Details</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onUpdateStatus(escalation)}>Update Status</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onAssignTeamMember(escalation)}>Assign Team Member</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onFollow(escalation)}>Follow Complaint</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )
    },
  },
]
