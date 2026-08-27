
"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as React from "react"
import { z } from "zod"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { useToast } from "@/hooks/use-toast"
import { useSettingsContext } from "@/context/settings-context"
import { useAuth } from "@/hooks/useAuth"
import { useEmployeeContext } from "@/context/employee-context"
import type { UserRole } from "@/types"

const formSchema = z.object({
  fullName: z.string().min(2, {
    message: "Employee name must be at least 2 characters.",
  }),
  email: z.string().email({
      message: "Please enter a valid email address.",
  }),
  role: z.string().optional(),
  department: z.string().optional(),
  hostel: z.string().optional(),
  isAdmin: z.boolean().default(false),
}).refine((data) => {
  // If Admin is selected, no other fields are required
  if (data.isAdmin) return true;

  // Role is always required for non-admins
  if (!data.role) return false;

  // Hostel Office requires a hostel selection
  if (data.role === "hostel_office") {
    return !!data.hostel;
  }

  // Other roles require a department
  return !!data.department;
}, {
  message: "Please select a role and the required field (department or hostel).",
  path: ["role"]
})

export function AddEmployeeForm() {
  const { settings } = useSettingsContext();
  const { toast } = useToast()
  const { user, isAdmin } = useAuth();
  const { addEmployee } = useEmployeeContext();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitProgress, setSubmitProgress] = React.useState<string>("");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: "",
      email: "",
      role: "",
      department: "",
      hostel: "",
      isAdmin: false,
    },
  })

  const selectedRole = form.watch("role");
  const isAdminSelected = form.watch("isAdmin");

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setSubmitProgress("Creating employee...");
    
    try {
        if (!user) {
            throw new Error("You must be logged in to invite employees");
        }

        if (!isAdmin) {
            throw new Error("Only administrators can invite employees.");
        }
        const result = await addEmployee({
            name: values.fullName,
            email: values.email,
            role: (values.isAdmin ? "admin" : values.role || "student") as UserRole,
            department: values.isAdmin ? "Management" : values.role === "hostel_office" ? "Hostel Office" : values.department || "General",
            hostel: values.hostel || undefined,
            isAdmin: values.isAdmin,
            isActive: true,
        });

        form.reset();

        if (result.emailSkipped && result.tempPassword) {
          toast({
            title: "Employee Added — Email Not Sent",
            description: `Invite email could not be delivered in this environment. Share these credentials with ${values.fullName} directly: Email: ${values.email} | Temp Password: ${result.tempPassword}`,
            duration: 30000,
          });
        } else {
          toast({ title: "Employee Invited", description: `${values.fullName} has been invited.` });
        }

    } catch (error: any) {
        console.error("Error inviting employee:", error);
        
        let errorMessage = "Failed to invite employee";
        if (error.message) {
            errorMessage = error.message;
        }

        toast({
            title: "Invitation Failed",
            description: errorMessage,
            variant: "destructive",
        });
    } finally {
        setIsSubmitting(false);
        setSubmitProgress("");
    }
  }

  return (
    <div>
      {!isAdmin ? (
        <div className="text-center py-8">
          <p className="text-muted-foreground">
            Only administrators can add new employees to the system.
          </p>
        </div>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Employee Name</FormLabel>
                    <FormControl>
                        <Input placeholder="Jane Smith" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Employee Email</FormLabel>
                    <FormControl>
                        <Input placeholder="jane.smith@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Role</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value} disabled={form.watch("isAdmin")}>
                            <FormControl>
                                <SelectTrigger>
                                <SelectValue placeholder="Select a role" />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {settings.roles.map((role) => (
                                    <SelectItem key={role} value={role}>{role}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                {(!isAdminSelected && selectedRole === "hostel_office") ? (
                  <FormField
                    control={form.control}
                    name="hostel"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Hostel</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a hostel" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {settings.hostels?.map((hostel) => (
                              <SelectItem key={hostel} value={hostel}>{hostel}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : (
                  <FormField
                    control={form.control}
                    name="department"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Department</FormLabel>
                         <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value} disabled={isAdminSelected}>
                            <FormControl>
                                <SelectTrigger>
                                <SelectValue placeholder="Select a department" />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {settings.departments.map((dep) => (
                                    <SelectItem key={dep} value={dep}>{dep}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                  />
                )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="isAdmin"
                    render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                            <FormControl>
                                <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                                <FormLabel>Is Admin</FormLabel>
                                <p className="text-sm text-muted-foreground">
                                    Grant administrative privileges
                                </p>
                            </div>
                        </FormItem>
                    )}
                />
            </div>
            <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto h-11">
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSubmitting ? submitProgress : "Invite Employee"}
            </Button>
          </form>
        </Form>
      )}
    </div>
  )
}
