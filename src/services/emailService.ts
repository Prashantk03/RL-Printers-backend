
interface EmailAttachment {
  name: string;
  content: string; // Base64-encoded file content
}

interface SendEmailOptions {
  to: string;
  subject: string;
  htmlContent: string;
  textContent?: string;
  attachments?: EmailAttachment[];
}

export const sendEmail = async ({
  to,
  subject,
  htmlContent,
  textContent,
  attachments,
}: SendEmailOptions): Promise<void> => {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME;

  if (!apiKey || !senderEmail || !senderName) {
    throw new Error("Brevo email configuration is missing.");
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: {
        name: senderName,
        email: senderEmail,
      },
      to: [{ email: to }],
      subject,
      htmlContent,
      ...(textContent ? { textContent } : {}),
      ...(attachments?.length ? { attachment: attachments } : {}),
    }),
  });

  if (!response.ok) {
    const errorData = await response.text();
    throw new Error(`Brevo email failed: ${errorData}`);
  }

  const result = await response.json();

  console.log("Email sent successfully. Message ID:", result.messageId);
};
