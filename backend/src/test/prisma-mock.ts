// Shared helper for unit tests: a jest-mocked stand-in for PrismaService that
// only implements the specific model methods each test needs, cast to bypass
// strict PrismaClient typing (tests pass real-shaped fake data, not live rows).
export function createPrismaMock() {
  const model = () => ({
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
    upsert: jest.fn(),
    delete: jest.fn(),
    deleteMany: jest.fn(),
    count: jest.fn(),
    groupBy: jest.fn(),
    aggregate: jest.fn(),
  });

  return {
    user: model(),
    refreshToken: model(),
    auditLog: model(),
    ticket: model(),
    ticketMessage: model(),
    label: model(),
    ticketLabel: model(),
    routingRule: model(),
    slaTarget: model(),
    notification: model(),
    patientCase: model(),
    caseTimelineEntry: model(),
    rfq: model(),
    rfqLine: model(),
    rfqLogEntry: model(),
    quote: model(),
    quoteOption: model(),
    quoteLogEntry: model(),
    prescription: model(),
    prescriptionCheck: model(),
    prescriptionQuery: model(),
    order: model(),
    orderLogEntry: model(),
    qaRelease: model(),
    qaCheck: model(),
    deviation: model(),
    customerAccount: model(),
    commercialDocument: model(),
    supplier: model(),
    supplierCertificate: model(),
    warehouseItem: model(),
    coldChainShipment: model(),
    employee: model(),
    leaveRequest: model(),
    holiday: model(),
    holidayRequest: model(),
    appSetting: model(),
    $transaction: jest.fn(),
    $queryRawUnsafe: jest.fn(),
    $executeRawUnsafe: jest.fn(),
  };
}

export type PrismaMock = ReturnType<typeof createPrismaMock>;
