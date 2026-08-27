export async function sendHtmlEmail(to: string, subject: string, html: string) {
  // Use Brevo API Key (or fall back to SMTP_PASSWORD since they are the same key in Brevo)
  const brevoApiKey = process.env.BREVO_API_KEY || process.env.SMTP_PASSWORD;

  if (!brevoApiKey || brevoApiKey === "YOUR_BREVO_API_KEY" || brevoApiKey === "YOUR_BREVO_SMTP_KEY") {
  console.warn("⚠️ Brevo API key configuration is missing or using placeholder key. Skipping email notification.");
  return { success: false, skipped: true, error: "Brevo API key is not configured" };
}



  // In development mode, skip actual sending to avoid IP restrictions
  if (process.env.NODE_ENV !== "production") {
    console.info("[BREVO DEV] Skipping email send in non-production environment.");
    return { success: true, skipped: true };
  }

  const brevoFromEmail = process.env.BREVO_FROM_EMAIL || process.env.SMTP_FROM_EMAIL || "atuljaiswalmanit@gmail.com";
  const brevoFromName = process.env.BREVO_FROM_NAME || "MANIT Hostel Escalation System";

  try {
    console.log(`[BREVO API] Sending email to ${to}...`);
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "accept": "application/json",
        "api-key": brevoApiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: brevoFromName,
          email: brevoFromEmail,
        },
        to: [
          {
            email: to,
          },
        ],
        subject: subject,
        htmlContent: html,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(JSON.stringify(errorData));
    }

    const data = await response.json();
    return { success: true, messageId: data.messageId || data.id };
  } catch (error) {
    console.error("[BREVO API ERROR] Failed to send email:", error);
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
}

// MANIT Email Template Wrapper
function getManitEmailWrapper(title: string, innerHtml: string) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <style>
        body {
          font-family: 'Inter', Arial, sans-serif;
          background-color: #F2F4F7;
          color: #333333;
          margin: 0;
          padding: 0;
          -webkit-font-smoothing: antialiased;
        }
        .wrapper {
          width: 100%;
          background-color: #F2F4F7;
          padding: 30px 15px;
          box-sizing: border-box;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          background-color: #FFFFFF;
          border-radius: 12px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.05);
          overflow: hidden;
          border: 1px solid #E4E7EC;
        }
        .header {
          background-color: #30475E;
          padding: 30px 20px;
          text-align: center;
          color: #FFFFFF;
          border-bottom: 4px solid #F05454;
        }
        .header h1 {
          margin: 0;
          font-size: 22px;
          font-weight: 800;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }
        .header p {
          margin: 5px 0 0 0;
          font-size: 13px;
          color: #B0C4DE;
          font-weight: 500;
        }
        .content {
          padding: 35px 25px;
          line-height: 1.6;
          font-size: 15px;
        }
        .footer {
          background-color: #F9FAFB;
          padding: 20px;
          text-align: center;
          font-size: 12px;
          color: #667085;
          border-top: 1px solid #EAECF0;
        }
        .button {
          display: inline-block;
          background-color: #F05454;
          color: #FFFFFF !important;
          text-decoration: none;
          padding: 12px 28px;
          border-radius: 6px;
          font-weight: 600;
          font-size: 15px;
          margin: 20px 0;
          text-align: center;
        }
        .badge {
          display: inline-block;
          padding: 4px 10px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
        }
        .badge-critical { background-color: #FEE4E2; color: #D92D20; }
        .badge-high { background-color: #FEF0C7; color: #B54708; }
        .badge-medium { background-color: #EFF8FF; color: #175CD3; }
        .badge-low { background-color: #ECFDF3; color: #027A48; }
        
        .badge-open { background-color: #F2F4F7; color: #344054; }
        .badge-assigned { background-color: #F4F3FF; color: #5925DC; }
        .badge-progress { background-color: #E0F2FE; color: #0369A1; }
        .badge-resolved { background-color: #D1FADF; color: #039855; }
        .badge-closed { background-color: #FEF3C7; color: #B54708; }
        
        .detail-table {
          width: 100%;
          border-collapse: collapse;
          margin: 20px 0;
          font-size: 14px;
        }
        .detail-table th {
          text-align: left;
          padding: 10px;
          background-color: #F9FAFB;
          border-bottom: 1px solid #EAECF0;
          color: #475467;
          width: 35%;
        }
        .detail-table td {
          padding: 10px;
          border-bottom: 1px solid #EAECF0;
          color: #1D2939;
        }
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="container">
          <div class="header">
            <h1>MANIT Hostel Portal</h1>
            <p>Maulana Azad National Institute of Technology, Bhopal</p>
          </div>
          <div class="content">
            ${innerHtml}
          </div>
          <div class="footer">
            <p>This is an automated system notification from MANIT Hostel Administration.</p>
            <p>Please do not reply directly to this email.</p>
            <p>&copy; ${new Date().getFullYear()} MANIT Bhopal. All rights reserved.</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
}

// 1. OTP Verification Email Template
export function getOtpEmailHtml(otp: string) {
  const inner = `
    <h2 style="color: #30475E; margin-top: 0;">Verify Your Account</h2>
    <p>Thank you for registering on the MANIT Hostel Escalation Tracker. Please use the following One-Time Password (OTP) to complete your signup process:</p>
    <div style="background-color: #F9FAFB; border: 1px dashed #D0D5DD; border-radius: 8px; padding: 20px; text-align: center; margin: 25px 0;">
      <span style="font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #30475E;">${otp}</span>
    </div>
    <p>This verification code is valid for <strong>15 minutes</strong>. If you did not initiate this request, you can safely ignore this email.</p>
  `;
  return getManitEmailWrapper("Verify Your MANIT Account", inner);
}

// 2. Password Reset Email Template
export function getPasswordResetEmailHtml(resetUrl: string) {
  const inner = `
    <h2 style="color: #30475E; margin-top: 0;">Password Reset Request</h2>
    <p>We received a request to reset the password for your account on the MANIT Hostel Escalation Portal.</p>
    <p>Please click the button below to set a new password:</p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="${resetUrl}" class="button">Reset Password</a>
    </div>
    <p>If the button doesn't work, you can copy and paste this URL into your browser:</p>
    <p style="word-break: break-all; font-size: 13px; color: #667085;"><a href="${resetUrl}">${resetUrl}</a></p>
    <p>This link is valid for <strong>1 hour</strong>. If you did not request this, please ignore this email; your password will remain secure.</p>
  `;
  return getManitEmailWrapper("Reset Your Password", inner);
}

// 3. Employee Invitation Email Template
export function getEmployeeInviteEmailHtml(name: string, role: string, resetUrl: string) {
  const inner = `
    <h2 style="color: #30475E; margin-top: 0;">Welcome to the Team, ${name}!</h2>
    <p>You have been added to the MANIT Hostel Escalation System as a <strong>${role.replace('_', ' ')}</strong>.</p>
    <p>To set up your account and choose your password, please click the button below:</p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="${resetUrl}" class="button">Set Up Your Account</a>
    </div>
    <p>Once set up, you can log in using your email to view and manage hostel escalations assigned to your role.</p>
    <p>If the button doesn't work, copy this link into your browser:</p>
    <p style="word-break: break-all; font-size: 13px; color: #667085;"><a href="${resetUrl}">${resetUrl}</a></p>
  `;
  return getManitEmailWrapper("Welcome to MANIT Hostel Portal", inner);
}

// 4. New Complaint Auto-Assignment Email Template (To Supervisor)
export function getNewComplaintEmailHtml(
  complaintId: string,
  title: string,
  department: string,
  studentName: string,
  hostelName: string,
  roomNumber: string,
  description: string,
  priority: string,
  dueAt?: Date | null
) {
  const badgeClass = `badge badge-${priority.toLowerCase()}`;
  const formattedDueDate = dueAt ? new Date(dueAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : "Not Configured";

  const inner = `
    <h2 style="color: #30475E; margin-top: 0;">🔔 New Complaint Automatically Assigned</h2>
    <p>Dear Supervisor,</p>
    <p>A new complaint has been filed and automatically assigned to your department based on category routing.</p>
    
    <table class="detail-table">
      <tr>
        <th>Complaint ID</th>
        <td><strong style="color: #F05454;">#${complaintId}</strong></td>
      </tr>
      <tr>
        <th>Title</th>
        <td><strong>${title}</strong></td>
      </tr>
      <tr>
        <th>Department</th>
        <td>${department}</td>
      </tr>
      <tr>
        <th>Priority</th>
        <td><span class="${badgeClass}">${priority}</span></td>
      </tr>
      <tr>
        <th>SLA Due Date</th>
        <td><span style="color: #D92D20; font-weight: 600;">${formattedDueDate}</span></td>
      </tr>
      <tr>
        <th>Student Name</th>
        <td>${studentName}</td>
      </tr>
      <tr>
        <th>Location</th>
        <td>${hostelName}, Room ${roomNumber}</td>
      </tr>
    </table>

    <h4 style="color: #30475E; margin-bottom: 5px;">Description:</h4>
    <div style="background-color: #F9FAFB; padding: 15px; border-left: 4px solid #30475E; border-radius: 4px; font-size: 14px; margin-bottom: 25px;">
      ${description}
    </div>

    <p>Please log in to the portal to review the complaint, assign a team member, and update its resolution status.</p>
  `;
  return getManitEmailWrapper(`Auto-Assignment: #${complaintId}`, inner);
}

// 5. Task Assignment Email Template (To Team Member)
export function getTaskAssignmentEmailHtml(
  complaintId: string,
  title: string,
  department: string,
  studentName: string,
  assignedBy: string,
  description: string,
  notes?: string | null
) {
  const inner = `
    <h2 style="color: #30475E; margin-top: 0;">🎯 New Task Assigned</h2>
    <p>Dear Team Member,</p>
    <p>You have been assigned to work on the following complaint by Supervisor <strong>${assignedBy}</strong>.</p>
    
    <table class="detail-table">
      <tr>
        <th>Complaint ID</th>
        <td><strong style="color: #F05454;">#${complaintId}</strong></td>
      </tr>
      <tr>
        <th>Title</th>
        <td><strong>${title}</strong></td>
      </tr>
      <tr>
        <th>Department</th>
        <td>${department}</td>
      </tr>
      <tr>
        <th>Student Name</th>
        <td>${studentName}</td>
      </tr>
      <tr>
        <th>Assigned By</th>
        <td>${assignedBy}</td>
      </tr>
    </table>

    <h4 style="color: #30475E; margin-bottom: 5px;">Description:</h4>
    <div style="background-color: #F9FAFB; padding: 15px; border-left: 4px solid #30475E; border-radius: 4px; font-size: 14px; margin-bottom: 20px;">
      ${description}
    </div>

    ${notes ? `
      <h4 style="color: #30475E; margin-bottom: 5px;">Assignment Notes:</h4>
      <div style="background-color: #FFF9E6; padding: 15px; border-left: 4px solid #F0B429; border-radius: 4px; font-size: 14px; margin-bottom: 20px;">
        ${notes}
      </div>
    ` : ''}

    <p>Please address this task as soon as possible. Update the progress status and post work comments in the tracking system as you go.</p>
  `;
  return getManitEmailWrapper(`Task Assigned: #${complaintId}`, inner);
}

// 6. Status Update Email (To Student)
export function getStatusUpdateStudentEmailHtml(
  complaintId: string,
  title: string,
  oldStatus: string,
  newStatus: string,
  commentText?: string | null
) {
  let statusBadgeClass = "badge badge-open";
  if (newStatus === "ASSIGNED") statusBadgeClass = "badge badge-assigned";
  if (newStatus === "IN_PROGRESS") statusBadgeClass = "badge badge-progress";
  if (newStatus === "RESOLVED") statusBadgeClass = "badge badge-resolved";
  if (newStatus === "CLOSED") statusBadgeClass = "badge badge-closed";

  const inner = `
    <h2 style="color: #30475E; margin-top: 0;">Status Update: #${complaintId}</h2>
    <p>Dear Student,</p>
    <p>The status of your complaint <strong>"${title}"</strong> has been updated.</p>

    <table class="detail-table">
      <tr>
        <th>Complaint ID</th>
        <td>#${complaintId}</td>
      </tr>
      <tr>
        <th>Previous Status</th>
        <td><span class="badge badge-open" style="text-decoration: line-through;">${oldStatus}</span></td>
      </tr>
      <tr>
        <th>New Status</th>
        <td><span class="${statusBadgeClass}">${newStatus}</span></td>
      </tr>
    </table>

    ${commentText ? `
      <h4 style="color: #30475E; margin-bottom: 5px;">Update Comments:</h4>
      <div style="background-color: #F9FAFB; padding: 15px; border-left: 4px solid #30475E; border-radius: 4px; font-size: 14px; margin-bottom: 20px;">
        ${commentText}
      </div>
    ` : ''}

    ${newStatus === "RESOLVED" ? `
      <div style="background-color: #ECFDF3; border: 1px solid #D1FADF; border-radius: 6px; padding: 15px; margin: 20px 0; color: #027A48;">
        <strong>🎉 Resolved!</strong> Our maintenance team has completed the work. Please review the ticket and close it once satisfied.
      </div>
    ` : ''}

    <p>Thank you for your patience.</p>
  `;
  return getManitEmailWrapper(`Status Update: #${complaintId}`, inner);
}

// 7. Status Update Email (To Hostel Office)
export function getStatusUpdateHostelOfficeEmailHtml(
  complaintId: string,
  title: string,
  oldStatus: string,
  newStatus: string,
  updatedBy: string,
  commentText?: string | null
) {
  const inner = `
    <h2 style="color: #30475E; margin-top: 0;">Hostel Office Notice: Ticket Status Change</h2>
    <p>An escalation record status has been updated.</p>

    <table class="detail-table">
      <tr>
        <th>Complaint ID</th>
        <td><strong style="color: #F05454;">#${complaintId}</strong></td>
      </tr>
      <tr>
        <th>Complaint Title</th>
        <td>${title}</td>
      </tr>
      <tr>
        <th>Status Transition</th>
        <td><strong>${oldStatus} &rarr; ${newStatus}</strong></td>
      </tr>
      <tr>
        <th>Actor</th>
        <td>${updatedBy}</td>
      </tr>
      <tr>
        <th>Timestamp</th>
        <td>${new Date().toLocaleString()}</td>
      </tr>
    </table>

    ${commentText ? `
      <h4 style="color: #30475E; margin-bottom: 5px;">Logs & Notes:</h4>
      <div style="background-color: #F9FAFB; padding: 15px; border-left: 4px solid #30475E; border-radius: 4px; font-size: 14px; margin-bottom: 20px;">
        ${commentText}
      </div>
    ` : ''}
  `;
  return getManitEmailWrapper(`Office Notice: #${complaintId}`, inner);
}
