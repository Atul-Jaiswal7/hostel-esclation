"use client"

import * as React from "react"
import type { ComplaintPriority, ComplaintStatus, Comment, Escalation } from "@/types"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/hooks/useAuth"

interface EscalationContextType {
  escalations: Escalation[]
  loading: boolean
  addEscalation: (payload: {
    title: string
    studentName: string
    studentEmail: string
    hostelName: string
    block: string
    roomNumber: string
    department: string
    category: string
    faultType: string
    scope: "room" | "floor" | "block" | "hostel"
    description: string
  }) => Promise<{ success: boolean; duplicate?: boolean; duplicates?: unknown[] }>
  addComment: (escalationId: string, comment: Omit<Comment, "id">) => Promise<void>
  updateEscalationStatus: (
    escalationId: string,
    status: ComplaintStatus,
    payload: { commentText?: string; workNote?: string; cannotResolveReason?: string; suggestedAction?: string }
  ) => Promise<void>
  assignTeamMember: (escalationId: string, teamMemberId: string) => Promise<void>
  followEscalation: (escalationId: string) => Promise<void>
  updatePriority: (escalationId: string, priority: ComplaintPriority) => Promise<void>
  refreshEscalations: () => Promise<void>
}

const EscalationContext = React.createContext<EscalationContextType | undefined>(undefined)

async function fetchEscalations() {
  const response = await fetch("/api/escalations", { credentials: "include" })
  if (!response.ok) {
    throw new Error("Failed to load escalations")
  }
  return response.json()
}

export function EscalationProvider({ children }: { children: React.ReactNode }) {
  const [escalations, setEscalations] = React.useState<Escalation[]>([])
  const [loading, setLoading] = React.useState(true)
  const { toast } = useToast()
  const { user, isAnonymous, loading: authLoading } = useAuth()

  const refreshEscalations = React.useCallback(async () => {
    if (!user || isAnonymous) {
      setEscalations([])
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const result = await fetchEscalations()
      setEscalations(result.escalations || [])
    } catch (error) {
      console.error("Error fetching escalations:", error)
      toast({ title: "Error fetching data", description: "Could not load complaints.", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [toast, user, isAnonymous])

  React.useEffect(() => {
    if (authLoading) {
      setLoading(true)
      return
    }
    void refreshEscalations()
  }, [authLoading, refreshEscalations])

  const addEscalation = async (payload: {
    title: string
    studentName: string
    studentEmail: string
    hostelName: string
    block: string
    roomNumber: string
    department: string
    category: string
    faultType: string
    scope: "room" | "floor" | "block" | "hostel"
    description: string
  }) => {
    try {
      const response = await fetch("/api/escalations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      })

      if (response.status === 409) {
        const result = await response.json()
        return { success: false, duplicate: true, duplicates: result.duplicates || [] }
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || "Could not create the complaint.")
      }

      await refreshEscalations()
      return { success: true }
    } catch (error) {
      console.error("Error adding escalation:", error)
      toast({ title: "Error", description: "Could not create the complaint.", variant: "destructive" })
      return { success: false }
    }
  }

  const addComment = async (escalationId: string, comment: Omit<Comment, "id">) => {
    const response = await fetch(`/api/escalations/${escalationId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ comment: comment.text }),
    })
    if (!response.ok) throw new Error("Could not add comment")
    await refreshEscalations()
  }

  const updateEscalationStatus = async (
    escalationId: string,
    status: ComplaintStatus,
    payload: { commentText?: string; workNote?: string; cannotResolveReason?: string; suggestedAction?: string }
  ) => {
    const response = await fetch(`/api/escalations/${escalationId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status, ...payload }),
    })
    if (!response.ok) {
      const result = await response.json().catch(() => ({}))
      throw new Error(result.error || "Could not update status")
    }
    await refreshEscalations()
  }

  const assignTeamMember = async (escalationId: string, teamMemberId: string) => {
    const response = await fetch(`/api/escalations/${escalationId}/assign-team-member`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ teamMemberId }),
    })
    if (!response.ok) throw new Error("Could not assign team member")
    await refreshEscalations()
  }

  const followEscalation = async (escalationId: string) => {
    const response = await fetch(`/api/escalations/${escalationId}/follow`, {
      method: "POST",
      credentials: "include",
    })
    if (!response.ok) throw new Error("Could not follow complaint")
    await refreshEscalations()
  }

  const updatePriority = async (escalationId: string, priority: ComplaintPriority) => {
    const response = await fetch(`/api/escalations/${escalationId}/priority`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ priority }),
    })
    if (!response.ok) throw new Error("Could not update priority")
    await refreshEscalations()
  }

  return (
    <EscalationContext.Provider
      value={{
        escalations,
        loading,
        addEscalation,
        addComment,
        updateEscalationStatus,
        assignTeamMember,
        followEscalation,
        updatePriority,
        refreshEscalations,
      }}
    >
      {children}
    </EscalationContext.Provider>
  )
}

export function useEscalationContext() {
  const context = React.useContext(EscalationContext)
  if (!context) {
    throw new Error("useEscalationContext must be used within an EscalationProvider")
  }
  return context
}
