"use client"

import * as React from "react"
import type { Employee } from "@/types"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/hooks/useAuth"

export interface AddEmployeeResult {
  emailSkipped?: boolean
  tempPassword?: string
  resetUrl?: string
}

interface EmployeeContextType {
  employees: Employee[]
  loading: boolean
  addEmployee: (employee: Omit<Employee, "id">) => Promise<AddEmployeeResult>
  refreshEmployees: () => Promise<void>
}

const EmployeeContext = React.createContext<EmployeeContextType | undefined>(undefined)

async function fetchEmployees() {
  const response = await fetch("/api/employees", { credentials: "include" })
  if (!response.ok) {
    throw new Error("Failed to load employees")
  }
  return response.json()
}

export function EmployeeProvider({ children }: { children: React.ReactNode }) {
  const [employees, setEmployees] = React.useState<Employee[]>([])
  const [loading, setLoading] = React.useState(true)
  const { toast } = useToast()
  const { user, isAnonymous, loading: authLoading } = useAuth()

  const refreshEmployees = React.useCallback(async () => {
    if (!user || isAnonymous) {
      setEmployees([])
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const result = await fetchEmployees()
      setEmployees(result.employees || [])
    } catch (error) {
      console.error("Error refreshing employees:", error)
      toast({ title: "Error", description: "Could not refresh employee data.", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [toast, user, isAnonymous])

  React.useEffect(() => {
    if (authLoading) {
      setLoading(true)
      return
    }

    void refreshEmployees()
  }, [authLoading, refreshEmployees])

  const addEmployee = async (employee: Omit<Employee, "id">): Promise<AddEmployeeResult> => {
    const response = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        fullName: employee.name,
        email: employee.email,
        role: employee.role,
        department: employee.department,
        hostel: employee.hostel,
        isAdmin: employee.isAdmin,
      }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      throw new Error(data.error || "Could not add the employee.")
    }
    await refreshEmployees()
    return { emailSkipped: data.emailSkipped, tempPassword: data.tempPassword, resetUrl: data.resetUrl }
  }

  const value = { employees, loading, addEmployee, refreshEmployees }

  return <EmployeeContext.Provider value={value}>{children}</EmployeeContext.Provider>
}

export function useEmployeeContext() {
  const context = React.useContext(EmployeeContext)
  if (context === undefined) {
    throw new Error("useEmployeeContext must be used within an EmployeeProvider")
  }
  return context
}
