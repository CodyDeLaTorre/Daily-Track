import "server-only";

type Email = { to: string; subject: string; text: string };

export async function sendEmail({ to, subject, text }: Email) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Email sending is not set up yet.");
  }
  // Development only: print the email instead of sending it
  console.log(`\n--- Email to ${to} ---\nSubject: ${subject}\n\n${text}\n---\n`);
}
