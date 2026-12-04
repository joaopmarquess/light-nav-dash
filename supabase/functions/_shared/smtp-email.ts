import * as React from 'npm:react@18.3.1'
import { renderAsync } from 'npm:@react-email/components@0.0.22'
import nodemailer from 'npm:nodemailer@6.9.16'
import { TEMPLATES } from './transactional-email-templates/registry.ts'

// Server-only: notification emails go through the company's SMTP server (SMTP_* secrets).
let transport: ReturnType<typeof nodemailer.createTransport> | null = null
function getTransport() {
  if (transport) return transport
  const host = Deno.env.get('SMTP_HOST'), user = Deno.env.get('SMTP_USER'), pass = Deno.env.get('SMTP_PASSWORD')
  if (!host || !user || !pass) throw new Error('SMTP não configurado')
  const port = Number(Deno.env.get('SMTP_PORT') || '587')
  transport = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } })
  return transport
}

export async function sendSmtpTemplateEmail(templateName: string, to: string, templateData: Record<string, any> = {}) {
  const template = TEMPLATES[templateName]
  if (!template) throw new Error(`Template '${templateName}' não encontrado`)
  const element = React.createElement(template.component, templateData)
  const html = await renderAsync(element)
  const text = await renderAsync(element, { plainText: true })
  const subject = typeof template.subject === 'function' ? template.subject(templateData) : template.subject
  await getTransport().sendMail({ from: Deno.env.get('SMTP_FROM') || Deno.env.get('SMTP_USER'), to: template.to || to, subject, html, text })
}
