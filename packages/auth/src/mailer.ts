import "server-only";
import nodemailer from "nodemailer";

export type Mail = { to: string; subject: string; html: string; text: string };

// Off until the project mailbox is configured. The host and port default to Gmail.
export const mailConfigured = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASSWORD);

// Synthetic accounts use reserved domains; sending there only bounces back to the project mailbox.
const reserved = /(\.(invalid|test|example|localhost)|@example\.(com|org|net))$/i;

export async function sendMail(mail: Mail): Promise<boolean> {
  const { SMTP_HOST: host = "smtp.gmail.com", SMTP_USER: user, SMTP_PASSWORD: pass } = process.env;
  if (!user || !pass || reserved.test(mail.to)) return false;
  const port = Number(process.env.SMTP_PORT ?? 465);
  const transport = nodemailer.createTransport({ host, port, secure: port === 465, requireTLS: port !== 465 && host !== "localhost",
    auth: { user, pass }, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000 });
  await transport.sendMail({ ...mail, to: { name: "", address: mail.to }, from: { name: "Dony", address: user } });
  return true;
}
