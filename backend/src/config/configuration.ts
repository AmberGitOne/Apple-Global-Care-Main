// Central, typed application configuration. Read once via @nestjs/config and
// injected everywhere else through ConfigService — never read process.env
// directly outside this file.
export default () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  apiPrefix: process.env.API_PREFIX || 'api/v1',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  // Origin of the Next.js frontend, e.g. http://localhost:3000 in dev or
  // https://apple-global-care-main.vercel.app in production. Used to build
  // *absolute* redirect URLs back to the SPA after the Gmail OAuth consent
  // screen (see email.controller.ts's /callback) — a relative path like
  // "/inbox" there would send the browser to the backend's own origin
  // instead (localhost:4000), since that's where the redirect response
  // itself is served from. Falls back to corsOrigin, which is already set
  // to the frontend's origin in every environment this app runs in.
  frontendUrl: (process.env.FRONTEND_URL || process.env.CORS_ORIGIN || 'http://localhost:3000').replace(/\/$/, ''),

  database: {
    url: process.env.DATABASE_URL,
  },

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },

  throttle: {
    ttl: parseInt(process.env.THROTTLE_TTL || '60', 10),
    limit: parseInt(process.env.THROTTLE_LIMIT || '120', 10),
  },

  // ---- Gmail OAuth / inbound email (mail inbox) ----
  gmail: {
    clientId: process.env.GMAIL_CLIENT_ID,
    clientSecret: process.env.GMAIL_CLIENT_SECRET,
    redirectUri: process.env.GMAIL_REDIRECT_URI || 'https://apple-global-care-main.onrender.com/api/v1/email/callback',
  },

  // ---- Outbound email (for sending PI/PO PDFs to customers/suppliers) ----
  // No defaults for host/user/pass on purpose: MailService checks
  // `smtp.host` truthiness to decide whether to actually attempt a send or
  // log-and-skip, so an unconfigured environment fails loudly and
  // predictably (a 503 from the API) rather than silently pretending to
  // send email that never goes anywhere.
  smtp: {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    fromName: process.env.SMTP_FROM_NAME || 'Apple Globalcare',
    fromEmail: process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER,
  },

  // ---- Company letterhead (used on generated PI/PO PDFs) ----
  company: {
    name: process.env.COMPANY_NAME || 'Apple Globalcare Private Limited',
    address:
      process.env.COMPANY_ADDRESS ||
      '09, Bhaveshwar Feather, Sector 15, Plot No C-16, Ulwe, Navi Mumbai',
    phone: process.env.COMPANY_PHONE || '9005009556',
    email: process.env.COMPANY_EMAIL || 'sales@appleglc.com',
    gstin: process.env.COMPANY_GSTIN || '27ABECA6311Q1ZD',
    state: process.env.COMPANY_STATE || '27-Maharashtra',
    bankSwift: process.env.COMPANY_BANK_SWIFT || 'ICICINBBCTS',
    drugLicence: process.env.COMPANY_DRUG_LICENCE || 'MH-RZ1-629652',
    // Optional: absolute paths to a logo/signature image file on disk. If
    // unset, the PDF renders a text-only letterhead/signature block instead
    // (see documents/pdf/commercial-document.pdf.ts) — no image is required
    // to generate a correct, usable document.
    // Bank account details are intentionally blank by default: they must be
    // supplied via env, never invented, and the PDF omits any row left empty.
    bankName: process.env.COMPANY_BANK_NAME || '',
    bankAccount: process.env.COMPANY_BANK_ACCOUNT || '',
    bankIfsc: process.env.COMPANY_BANK_IFSC || '',
    logoPath: process.env.COMPANY_LOGO_PATH || '',
    signaturePath: process.env.COMPANY_SIGNATURE_PATH || '',
    // Unicode TTF fonts so the rupee sign renders. Falls back to Helvetica
    // with "Rs." if the files are missing.
    fontRegularPath: process.env.PDF_FONT_REGULAR || 'C:\\Windows\\Fonts\\arial.ttf',
    fontBoldPath: process.env.PDF_FONT_BOLD || 'C:\\Windows\\Fonts\\arialbd.ttf',
  },
});
