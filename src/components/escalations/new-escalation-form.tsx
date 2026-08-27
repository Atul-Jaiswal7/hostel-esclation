"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as React from "react"
import { z } from "zod"
import { Loader2, Wand2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { getDepartmentSuggestion } from "@/lib/actions"
import { useEscalationContext } from "@/context/escalation-context"
import { useSettingsContext } from "@/context/settings-context"

const HOSTEL_OPTIONS = Array.from({ length: 12 }, (_, i) => `Hostel ${i + 1}`)
const BLOCK_OPTIONS = ["A", "B", "C", "D"]

const formSchema = z.object({
  title: z.string().min(5, { message: "Title must be at least 5 characters." }),
  studentName: z.string().min(2, { message: "Student name must be at least 2 characters." }),
  studentEmail: z.string().email({ message: "Please enter a valid email address." }),
  hostelName: z.string().min(1, { message: "Hostel is required." }),
  block: z.string().min(1, { message: "Block is required." }),
  roomNumber: z.string().min(1, { message: "Room number is required." }),
  description: z.string().min(10, { message: "Description must be at least 10 characters." }).max(500),
  department: z.string().min(1, { message: "Department is required." }),
})

export function NewEscalationForm() {
  const { addEscalation } = useEscalationContext()
  const { settings } = useSettingsContext()
  const { toast } = useToast()
  const [isSuggesting, setIsSuggesting] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [suggestion, setSuggestion] = React.useState<string | null>(null)
  const [duplicateInfo, setDuplicateInfo] = React.useState<string | null>(null)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      studentName: "",
      studentEmail: "",
      hostelName: "",
      block: "",
      roomNumber: "",
      description: "",
      department: "",
    },
  })

  const handleSuggestDepartment = React.useCallback(async () => {
    const description = form.getValues("description")
    if (description.length < 10) return
    setIsSuggesting(true)
    setSuggestion(null)
    try {
      const result = await getDepartmentSuggestion(description)
      if (result.department && settings.departments.includes(result.department)) {
        setSuggestion(result.department)
      }
    } finally {
      setIsSuggesting(false)
    }
  }, [form, settings.departments])

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true)
    setDuplicateInfo(null)
    const result = await addEscalation({
      ...values,
      category: values.department,
      faultType: values.department,
      scope: "room",
    })

    if (result.duplicate) {
      setDuplicateInfo("A similar complaint already exists. You can follow the existing complaint from the complaints list.")
      toast({
        title: "Duplicate detected",
        description: "A similar complaint already exists.",
        variant: "destructive",
      })
      setIsSubmitting(false)
      return
    }

    if (result.success) {
      toast({
        title: "Complaint created",
        description: `A new complaint has been created for ${values.studentName}.`,
      })
      form.reset()
      setSuggestion(null)
    }
    setIsSubmitting(false)
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8 max-w-2xl mx-auto">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Complaint Title</FormLabel>
              <FormControl>
                <Input placeholder="Leaking tap in washroom" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="studentName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Student Name</FormLabel>
                <FormControl>
                  <Input placeholder="Rahul Sharma" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="studentEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Student Email</FormLabel>
                <FormControl>
                  <Input placeholder="rahul.sharma@manit.ac.in" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField
            control={form.control}
            name="hostelName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Hostel</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a hostel" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {HOSTEL_OPTIONS.map((hostel) => (
                      <SelectItem key={hostel} value={hostel}>
                        {hostel}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="block"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Block</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a block" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {BLOCK_OPTIONS.map((block) => (
                      <SelectItem key={block} value={block}>
                        {block}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="roomNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Room Number</FormLabel>
                <FormControl>
                  <Input placeholder="101" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea placeholder="Describe the issue in detail..." rows={5} {...field} onBlur={handleSuggestDepartment} />
              </FormControl>
              <FormDescription>Provide enough detail for the assigned team to act quickly.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="department"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category / Department</FormLabel>
              <div className="flex items-center gap-2">
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a department" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {settings.departments.map((department) => (
                      <SelectItem key={department} value={department}>
                        {department}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="button" variant="outline" size="icon" onClick={handleSuggestDepartment} disabled={isSuggesting}>
                  {isSuggesting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                </Button>
              </div>
              {suggestion ? (
                <Button type="button" variant="outline" size="sm" onClick={() => form.setValue("department", suggestion, { shouldValidate: true })}>
                  Use suggested category: {suggestion}
                </Button>
              ) : null}
              <FormMessage />
            </FormItem>
          )}
        />
        {duplicateInfo ? <p className="text-sm text-destructive">{duplicateInfo}</p> : null}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Create Complaint
        </Button>
      </form>
    </Form>
  )
}
