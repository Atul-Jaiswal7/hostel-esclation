export async function sendHtmlEmail(to: string, subject: string, html: string) {
  // Use Brevo API Key (or fall back to SMTP_PASSWORD since they are the same key in Brevo)
  const brevoApiKey = process.env.BREVO_API_KEY || process.env.SMTP_PASSWORD;

  if (!brevoApiKey || brevoApiKey === "YOUR_BREVO_API_KEY" || brevoApiKey === "YOUR_BREVO_SMTP_KEY") {
    console.warn("⚠️ Brevo API key configuration is missing or using placeholder key. Skipping email notification.");
    return { success: false, skipped: true, error: "Brevo API key is not configured" };
  }

  const brevoFromEmail = process.env.BREVO_FROM_EMAIL || process.env.SMTP_FROM_EMAIL || "atuljaiswalmanit@gmail.com";
  const brevoFromName = process.env.BREVO_FROM_NAME || "Campus Connect";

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

