"use client"

import * as React from "react"
import type { Employee } from "@/types"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/hooks/useAuth"

interface EmployeeContextType {
  employees: Employee[]
  loading: boolean
  addEmployee: (employee: Omit<Employee, "id">) => Promise<void>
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

  const addEmployee = async (employee: Omit<Employee, "id">) => {
    try {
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
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || "Could not add the employee.")
      }
      await refreshEmployees()
    } catch (error) {
      console.error("Error adding employee:", error)
      toast({ title: "Error", description: "Could not add the employee.", variant: "destructive" })
    }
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
