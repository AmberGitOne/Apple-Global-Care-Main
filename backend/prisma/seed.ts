// Seeds the database with realistic starter data, modelled on the legacy
// frontend's SEED object (frontend/src/lib/legacy/runtime.js) so the API
// behaves sensibly the moment the backend is pointed at the Next.js app.
import { PrismaClient, Department, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// Every login's email/password follows one fixed, predictable pattern:
//   email:    {department}@appleglobalcare.com
//   password: {department}@123!
// where {department} is the lowercased Role enum value (e.g. "dsales",
// "dpharm", "dadmin") — the exact same key the legacy router's ROLES object
// and the "View as" dropdown already use internally, so there's a single
// consistent identifier for a role across the whole system. See README.md
// at the repo root for the full printed credentials table.
function credentialsFor(role: Role) {
  const dept = role.toLowerCase();
  return { email: `${dept}@appleglobalcare.com`, password: `${dept}@123!` };
}

async function main() {
  console.log('Seeding...');

  // ---- One real login per role, so every team can sign in directly instead
  // of only being reachable via the Admin-only "View as" preview dropdown.
  // Names/initials/home-department match the legacy ROLES object exactly
  // (frontend/src/lib/legacy/router.js) so the signed-in person's name/avatar
  // caption in the topbar matches what the demo always showed for that role.
  // Role.ADMIN always has full access to every screen (ROLES.admin.all ===
  // true in the legacy router); every other role here is restricted to its
  // own department's screens by that same router's nav whitelist — see
  // frontend/README.md / the Admin screen's "Roles & permissions" card.
  const teamLogins: Array<{
    role: Role;
    name: string;
    initials: string;
    department?: Department;
    jobTitle: string;
  }> = [
    { role: Role.ADMIN, name: 'Raj K.', initials: 'RK', jobTitle: 'Admin · board' },
    { role: Role.SBU, name: 'R. Kanyal', initials: 'RK', department: Department.SALES, jobTitle: 'SBU head · Apollo' },
    { role: Role.DSALES, name: 'Marco B.', initials: 'MB', department: Department.SALES, jobTitle: 'Sales lead' },
    { role: Role.DMKT, name: 'Aisha K.', initials: 'AK', department: Department.MARKETING, jobTitle: 'Marketing lead' },
    { role: Role.DDIGITAL, name: 'Tom R.', initials: 'TR', department: Department.DIGITAL, jobTitle: 'Digital marketing lead' },
    { role: Role.DDESIGN, name: 'Neha S.', initials: 'NS', department: Department.DESIGN, jobTitle: 'Design lead' },
    { role: Role.DSUPPORT, name: 'Priya N.', initials: 'PN', department: Department.SUPPORT, jobTitle: 'Senior agent · Support desk' },
    { role: Role.DPROC, name: 'Rosa M.', initials: 'RM', department: Department.PROCESSING, jobTitle: 'Processing lead' },
    { role: Role.DSHIP, name: 'Colm B.', initials: 'CB', department: Department.SHIPPING, jobTitle: 'Shipping lead' },
    { role: Role.DWH, name: 'Bart K.', initials: 'BK', department: Department.WAREHOUSE, jobTitle: 'Warehouse lead' },
    { role: Role.DSOURCE, name: 'Yusuf A.', initials: 'YA', department: Department.SOURCING, jobTitle: 'Sourcing lead' },
    { role: Role.DPHARM, name: 'Dr. Sara M.', initials: 'SM', department: Department.PHARMACY, jobTitle: 'Responsible pharmacist' },
    { role: Role.DQUAL, name: 'Grace A.', initials: 'GA', department: Department.QUALITY, jobTitle: 'QA & regulatory lead' },
    { role: Role.DACCT, name: 'Jia L.', initials: 'JL', department: Department.ACCOUNTS, jobTitle: 'Accounts lead' },
    { role: Role.DLEGAL, name: 'Claire D.', initials: 'CD', department: Department.LEGAL, jobTitle: 'Counsel · case to case' },
    { role: Role.DIT, name: 'Ravi K.', initials: 'RK', department: Department.IT, jobTitle: 'IT & systems lead' },
    { role: Role.DADMIN, name: 'Hannah P.', initials: 'HP', department: Department.HR_ADMIN, jobTitle: 'HR lead' },
  ];

  let support: { id: string } | null = null;
  for (const u of teamLogins) {
    const { email, password } = credentialsFor(u.role);
    const passwordHash = await bcrypt.hash(password, 10);
    const created = await prisma.user.upsert({
      where: { email },
      create: {
        email,
        passwordHash,
        name: u.name,
        initials: u.initials,
        role: u.role,
        department: u.department,
        jobTitle: u.jobTitle,
      },
      update: { passwordHash }, // re-running the seed resets to the documented password
    });
    if (u.role === Role.DSUPPORT) support = created;
  }
  if (!support) throw new Error('DSUPPORT seed user was not created');

  // ---- Routing rules (legacy SEED.rules — keyword → desk) ----
  const rules: Array<[string, Department]> = [
    ['invoice|payment|credit|receipt', Department.ACCOUNTS],
    ['prescription|rx|dose|side effect', Department.PHARMACY],
    ['parcel|delivery|shipment|courier|customs', Department.SHIPPING],
    ['quote|price|proforma|order', Department.SALES],
    ['batch|coa|recall|deviation|certificate', Department.QUALITY],
    ['contract|clause|agreement|legal', Department.LEGAL],
    ['leave|payslip|salary|holiday|offer letter', Department.HR_ADMIN],
    ['rfq|supplier|sourcing', Department.SOURCING],
  ];
  for (const [i, [keywords, desk]] of rules.entries()) {
    await prisma.routingRule.upsert({
      where: { id: `seed-rule-${i}` },
      create: { id: `seed-rule-${i}`, keywords, desk, position: i },
      update: { keywords, desk, position: i },
    });
  }

  // ---- SLA targets (legacy SEED.sla) ----
  const slas: Array<[Department, string]> = [
    [Department.SALES, '4 h'],
    [Department.SUPPORT, '2 h'],
    [Department.PHARMACY, '4 h'],
    [Department.SHIPPING, '2 h'],
    [Department.ACCOUNTS, '8 h'],
    [Department.QUALITY, '8 h'],
    [Department.LEGAL, '24 h'],
    [Department.HR_ADMIN, '8 h'],
    [Department.SOURCING, '8 h'],
    [Department.PROCESSING, '4 h'],
  ];
  for (const [desk, firstReply] of slas) {
    await prisma.slaTarget.upsert({
      where: { desk },
      create: { desk, firstReply },
      update: { firstReply },
    });
  }

  // ---- Labels (legacy SEED.labels) ----
  const labels = [
    { name: 'VIP patient', colour: '#D93025' },
    { name: 'Tender', colour: '#7C3AED' },
    { name: 'Follow-up', colour: '#F59E0B' },
    { name: 'Insurance', colour: '#1D4ED8' },
  ];
  for (const label of labels) {
    await prisma.label.upsert({
      where: { name: label.name },
      create: label,
      update: {},
    });
  }

  // ---- App settings (legacy SEED.marginFloor) ----
  await prisma.appSetting.upsert({
    where: { key: 'marginFloor' },
    create: { key: 'marginFloor', value: '10' },
    update: {},
  });

  // ---- One demo patient case + ticket, so the service desk isn't empty ----
  const demoCase = await prisma.patientCase.upsert({
    where: { code: 'CA-2026-0418' },
    create: {
      code: 'CA-2026-0418',
      patientName: 'Den R.',
      drug: 'Blinatumomab 35 mcg',
      destination: 'Ireland · hospital pharmacy',
      managerId: support.id,
    },
    update: {},
  });

  await prisma.ticket.upsert({
    where: { code: 'TK-58120' },
    create: {
      code: 'TK-58120',
      fromName: 'Den R.',
      fromKind: 'Patient',
      subject: 'Quote for cycles 4 and 5',
      preview: 'Could you confirm the lead time on the next two cycles?',
      channel: 'WHATSAPP',
      desk: Department.SALES,
      ownerId: support.id,
      caseId: demoCase.id,
      messages: {
        create: [
          {
            side: 'IN',
            channel: 'WHATSAPP',
            body: 'Could you confirm the lead time on the next two cycles?',
          },
        ],
      },
    },
    update: {},
  });

  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
