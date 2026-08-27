"use client"

import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Loader2, Wand2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useEscalationContext } from "@/context/escalation-context"
import { useSettingsContext } from "@/context/settings-context"
import { useToast } from "@/hooks/use-toast"
import type { Escalation, ComplaintStatus, ComplaintPriority } from "@/types"

const formSchema = z
  .object({
    status: z.string().min(1),
    priority: z.string().optional(),
    comment: z.string().optional(),
    workNote: z.string().optional(),
    cannotResolveReason: z.string().optional(),
    suggestedAction: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.status === "CANNOT_RESOLVE") {
      if (!values.cannotResolveReason?.trim()) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["cannotResolveReason"], message: "Reason is required." })
      }
      if (!values.suggestedAction?.trim()) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["suggestedAction"], message: "Suggested action is required." })
      }
    }
  })

export function UpdateStatusDialog({
  escalation,
  isOpen,
  onClose,
}: {
  escalation: Escalation | null
  isOpen: boolean
  onClose: () => void
}) {
  const { updateEscalationStatus } = useEscalationContext()
  const { settings } = useSettingsContext()
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [isSuggestingPriority, setIsSuggestingPriority] = React.useState(false)
  const [suggestedPriority, setSuggestedPriority] = React.useState<ComplaintPriority | null>(null)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      status: escalation?.status || "OPEN",
      priority: escalation?.priority || "MEDIUM",
      comment: "",
      workNote: "",
      cannotResolveReason: "",
      suggestedAction: "",
    },
  })

  React.useEffect(() => {
    if (escalation) {
      form.reset({
        status: escalation.status,
        priority: escalation.priority,
        comment: "",
        workNote: "",
        cannotResolveReason: escalation.cannotResolveReason || "",
        suggestedAction: escalation.suggestedAction || "",
      })
    }
  }, [escalation, form])

  const selectedStatus = form.watch("status")

  const handleSuggestPriority = React.useCallback(async () => {
    if (!escalation?.description) return
    setIsSuggestingPriority(true)
    setSuggestedPriority(null)
    try {
      const response = await fetch("/api/ai/suggest-department", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: escalation.description }),
      })
      const data = await response.json()
      if (data.priority) {
        setSuggestedPriority(data.priority)
      }
    } catch (error) {
      console.error("Error suggesting priority:", error)
    } finally {
      setIsSuggestingPriority(false)
    }
  }, [escalation?.description])

  if (!escalation) return null

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!escalation) return
    setIsSubmitting(true)
    try {
      await updateEscalationStatus(escalation.id, values.status as ComplaintStatus, {
        commentText: values.comment,
        workNote: values.workNote,
        cannotResolveReason: values.cannotResolveReason,
        suggestedAction: values.suggestedAction,
      })
      
      // Update priority if changed
      if (values.priority && values.priority !== escalation.priority) {
        await fetch(`/api/escalations/${escalation.id}/priority`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ priority: values.priority }),
        })
      }
      
      toast({ title: "Status Updated", description: `Complaint #${escalation.id} is now ${values.status}.` })
      onClose()
    } catch (error) {
      toast({ title: "Error", description: error instanceof Error ? error.message : "Could not update status.", variant: "destructive" })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Update Complaint #{escalation.id}</DialogTitle>
          <DialogDescription>Update the complaint status, priority, and add optional operational notes.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {settings.statuses.map((status) => (
                          <SelectItem key={status} value={status}>
                            {status}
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
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <div className="flex items-center gap-2">
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select priority" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {settings.priorities.map((priority) => (
                            <SelectItem key={priority} value={priority}>
                              {priority}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={handleSuggestPriority}
                        disabled={isSuggestingPriority}
                        title="AI Suggest Priority"
                      >
                        {isSuggestingPriority ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Wand2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    {suggestedPriority && suggestedPriority !== field.value && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-2"
                        onClick={() => form.setValue("priority", suggestedPriority, { shouldValidate: true })}
                      >
                        Use AI suggested: {suggestedPriority}
                      </Button>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="comment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Comment</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Share an update for the student/followers..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="workNote"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Work Note</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Internal work performed..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {selectedStatus === "CANNOT_RESOLVE" ? (
              <>
                <FormField
                  control={form.control}
                  name="cannotResolveReason"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cannot Resolve Reason</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Why this cannot be resolved at the team-member level..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="suggestedAction"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Suggested Action</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Recommend reassignment, escalation, or closure..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Save
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
