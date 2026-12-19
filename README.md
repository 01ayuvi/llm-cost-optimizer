# Rightsize

## Environment variables

Put these in `.env.local` on your machine and in the Vercel project settings. Never commit them.

| Name | Used for | If it is missing |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Saved reports, leads, rate limits | The calculator works; saving and the plain-English box do not |
| `GEMINI_API_KEY` | The plain-English box | The manual form still works |
| `RESEND_API_KEY` | Emailing the report link | The report is saved and the link is shown on screen |
| `RESEND_FROM` (optional) | Sender, such as `Rightsize <reports@yourdomain.com>` | Resend's test sender is used |

Run every file in `supabase/migrations`, in order, in the Supabase SQL editor.

## Known limitations

- **Report emails only reach the project owner.** We have no verified domain, so we use
  Resend's test sender, which only delivers to the address of the Resend account. For everyone
  else, the report and lead are still saved, and the page says the email failed and shows the
  link to copy. To fix it, verify a domain in Resend and set `RESEND_FROM`.
- **Price alerts and call requests are collected, not automated.** They are stored in the
  `leads` table (`price_alert`, `call_requested`). Someone has to read the list and send the
  emails.
- **A missing report returns status 200, not 404.** The page says the report was not found and
  tells search engines not to index it. Next.js starts sending the page before the database
  answers, so it is too late to change the status.
