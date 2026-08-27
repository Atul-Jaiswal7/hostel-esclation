import { sendHtmlEmail, getNewComplaintEmailHtml, getTaskAssignmentEmailHtml, getStatusUpdateStudentEmailHtml } from '@/lib/email';
import { userRepository } from '@/repositories';
import type { Complaint } from '@/db/schema';

export class EmailService {
  /**
   * Send notification when a complaint is created and auto-assigned to supervisor
   */
  async notifyNewComplaintAssignment(complaint: Complaint, supervisorEmail: string): Promise<void> {
    try {
      const html = getNewComplaintEmailHtml(
        complaint.id,
        complaint.title,
        complaint.department,
        complaint.studentName,
        complaint.hostelName,
        complaint.roomNumber,
        complaint.description,
        complaint.priority,
        complaint.dueAt
      );

      await sendHtmlEmail(
        supervisorEmail,
        `New Complaint Assigned: ${complaint.title}`,
        html
      );
    } catch (error) {
      console.error('Failed to send new complaint notification:', error);
      // Don't throw - email failure shouldn't block complaint creation
    }
  }

  /**
   * Send notification when a team member is assigned to a complaint
   */
  async notifyTeamMemberAssignment(
    complaint: Complaint,
    teamMemberEmail: string,
    supervisorName: string,
    notes?: string
  ): Promise<void> {
    try {
      const html = getTaskAssignmentEmailHtml(
        complaint.id,
        complaint.title,
        complaint.department,
        complaint.studentName,
        supervisorName,
        complaint.description,
        notes
      );

      await sendHtmlEmail(
        teamMemberEmail,
        `Task Assigned: ${complaint.title}`,
        html
      );
    } catch (error) {
      console.error('Failed to send team member assignment notification:', error);
      // Don't throw - email failure shouldn't block assignment
    }
  }

  /**
   * Send notification when complaint status is updated (to student)
   */
  async notifyStatusUpdate(
    complaint: Complaint,
    newStatus: string,
    notes?: string
  ): Promise<void> {
    try {
      const html = getStatusUpdateStudentEmailHtml(
        complaint.id,
        complaint.title,
        newStatus,
        notes || `Your complaint status has been updated to ${newStatus}.`
      );

      await sendHtmlEmail(
        complaint.studentEmail,
        `Status Update: ${complaint.title}`,
        html
      );
    } catch (error) {
      console.error('Failed to send status update notification:', error);
      // Don't throw - email failure shouldn't block status update
    }
  }

  /**
   * Send notification when complaint is resolved
   */
  async notifyComplaintResolved(complaint: Complaint): Promise<void> {
    try {
      const html = getStatusUpdateStudentEmailHtml(
        complaint.id,
        complaint.title,
        'RESOLVED',
        'Your complaint has been resolved. Please verify if the issue is fully fixed.'
      );

      await sendHtmlEmail(
        complaint.studentEmail,
        `Complaint Resolved: ${complaint.title}`,
        html
      );
    } catch (error) {
      console.error('Failed to send complaint resolved notification:', error);
    }
  }

  /**
   * Send notification when complaint is reopened
   */
  async notifyComplaintReopened(complaint: Complaint, reason?: string): Promise<void> {
    try {
      const supervisorName = complaint.assignedSupervisorId
        ? (await userRepository.findById(complaint.assignedSupervisorId))?.name || 'Supervisor'
        : 'Supervisor';

      // Custom HTML for reopened notification
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Complaint Reopened</title>
        </head>
        <body style="font-family: 'Inter', Arial, sans-serif; background-color: #F2F4F7; color: #333333; margin: 0; padding: 0;">
          <div style="width: 100%; background-color: #F2F4F7; padding: 30px 15px;">
            <div style="max-width: 600px; margin: 0 auto; background-color: #FFFFFF; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); padding: 40px;">
              <div style="text-align: center; border-bottom: 1px solid #E5E7EB; padding-bottom: 20px; margin-bottom: 30px;">
                <h1 style="color: #30475E; margin: 0; font-size: 20px;">MANIT Hostel Escalation Tracker</h1>
              </div>
              <h2 style="color: #D92D20; margin-top: 0;">🔄 Complaint Reopened</h2>
              <p>Your complaint has been reopened as the issue may not have been fully resolved.</p>
              <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                <tr>
                  <th style="background-color: #F3F4F6; padding: 12px; text-align: left; font-weight: 600; border: 1px solid #E5E7EB; color: #374151;">Complaint ID</th>
                  <td style="padding: 12px; border: 1px solid #E5E7EB;"><strong>#${complaint.id}</strong></td>
                </tr>
                <tr>
                  <th style="background-color: #F3F4F6; padding: 12px; text-align: left; font-weight: 600; border: 1px solid #E5E7EB; color: #374151;">Title</th>
                  <td style="padding: 12px; border: 1px solid #E5E7EB;">${complaint.title}</td>
                </tr>
                <tr>
                  <th style="background-color: #F3F4F6; padding: 12px; text-align: left; font-weight: 600; border: 1px solid #E5E7EB; color: #374151;">Status</th>
                  <td style="padding: 12px; border: 1px solid #E5E7EB;"><span style="background-color: #FEE2E2; color: #DC2626; padding: 4px 12px; border-radius: 4px;">REOPENED</span></td>
                </tr>
              </table>
              ${reason ? `
                <h4 style="color: #30475E; margin-bottom: 5px;">Reason:</h4>
                <div style="background-color: #FEF3C7; padding: 15px; border-left: 4px solid #F59E0B; border-radius: 4px; font-size: 14px; margin-bottom: 20px;">
                  ${reason}
                </div>
              ` : ''}
              <p>The ${supervisorName} will review this and assign a team member to resolve the issue. We appreciate your patience and feedback.</p>
              <p style="color: #667085; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #E5E7EB;">
                This is an automated message. Please do not reply to this email.
              </p>
            </div>
          </div>
        </body>
        </html>
      `;

      await sendHtmlEmail(
        complaint.studentEmail,
        `Complaint Reopened: ${complaint.title}`,
        html
      );
    } catch (error) {
      console.error('Failed to send complaint reopened notification:', error);
    }
  }

  /**
   * Send notification for reassignment request
   */
  async notifyReassignmentRequest(
    complaintId: string,
    complaintTitle: string,
    requestingTeamMemberName: string,
    supervisorEmail: string,
    reason: string
  ): Promise<void> {
    try {
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Reassignment Request</title>
        </head>
        <body style="font-family: 'Inter', Arial, sans-serif; background-color: #F2F4F7; color: #333333; margin: 0; padding: 0;">
          <div style="width: 100%; background-color: #F2F4F7; padding: 30px 15px;">
            <div style="max-width: 600px; margin: 0 auto; background-color: #FFFFFF; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); padding: 40px;">
              <div style="text-align: center; border-bottom: 1px solid #E5E7EB; padding-bottom: 20px; margin-bottom: 30px;">
                <h1 style="color: #30475E; margin: 0; font-size: 20px;">MANIT Hostel Escalation Tracker</h1>
              </div>
              <h2 style="color: #2563EB; margin-top: 0;">📋 Reassignment Request Pending</h2>
              <p>A team member has requested reassignment for a complaint in your department.</p>
              <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                <tr>
                  <th style="background-color: #F3F4F6; padding: 12px; text-align: left; font-weight: 600; border: 1px solid #E5E7EB; color: #374151;">Complaint ID</th>
                  <td style="padding: 12px; border: 1px solid #E5E7EB;"><strong>#${complaintId}</strong></td>
                </tr>
                <tr>
                  <th style="background-color: #F3F4F6; padding: 12px; text-align: left; font-weight: 600; border: 1px solid #E5E7EB; color: #374151;">Complaint Title</th>
                  <td style="padding: 12px; border: 1px solid #E5E7EB;">${complaintTitle}</td>
                </tr>
                <tr>
                  <th style="background-color: #F3F4F6; padding: 12px; text-align: left; font-weight: 600; border: 1px solid #E5E7EB; color: #374151;">Requested By</th>
                  <td style="padding: 12px; border: 1px solid #E5E7EB;">${requestingTeamMemberName}</td>
                </tr>
              </table>
              <h4 style="color: #30475E; margin-bottom: 5px;">Reason for Reassignment:</h4>
              <div style="background-color: #DBEAFE; padding: 15px; border-left: 4px solid #0284C7; border-radius: 4px; font-size: 14px; margin-bottom: 25px;">
                ${reason}
              </div>
              <p>Please review this request and approve or reject it based on your assessment. Log in to the portal to manage pending reassignment requests.</p>
              <p style="color: #667085; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #E5E7EB;">
                This is an automated message. Please do not reply to this email.
              </p>
            </div>
          </div>
        </body>
        </html>
      `;

      await sendHtmlEmail(
        supervisorEmail,
        `Reassignment Request: ${complaintTitle}`,
        html
      );
    } catch (error) {
      console.error('Failed to send reassignment request notification:', error);
    }
  }
}

export const emailService = new EmailService();
