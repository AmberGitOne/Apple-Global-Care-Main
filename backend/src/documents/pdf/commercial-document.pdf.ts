import * as fs from 'fs';
import PDFDocument = require('pdfkit');
import { CommercialDocType } from '@prisma/client';
import { currencyWordLabel } from '../utils/currency';
import { amountInWords } from '../utils/number-to-words';

export interface CompanyLetterhead {
  name: string;
  address: string;
  phone: string;
  email: string;
  gstin: string;
  state: string;
  bankSwift: string;
  drugLicence: string;
  bankName?: string;
  bankAccount?: string;
  bankIfsc?: string;
  logoPath?: string;
  signaturePath?: string;
  /** Optional TTF paths for Unicode text (e.g. the rupee sign). */
  fontRegularPath?: string;
  fontBoldPath?: string;
}

export interface DocumentLineItem {
  name: string;
  hsnSac?: string | null;
  quantity: number;
  unit?: string | null;
  pricePerUnit: number;
  pack?: string | null;
  leadTime?: string | null;
  gstRate?: number | null;
}

export interface CommercialDocumentPdfInput {
  type: CommercialDocType;
  docNumber: string;
  createdAt: Date;
  partyName: string;
  partyAddress?: string | null;
  partyEmail?: string | null;
  partyGstin?: string | null;
  partyState?: string | null;
  placeOfSupply?: string | null;
  dueDate?: string | null;
  terms?: string | null;
  lineItems: DocumentLineItem[];
  currency: string;
  shipping: number;
  advancePaid: number;
  notes?: string | null;
  preparedBy?: string | null;
  paymentTerms?: string | null;
  deliveryTerms?: string | null;
  priceBasis?: string | null;
  samplesTerms?: string | null;
  documentsOnOrder?: string | null;
  termsAndConditions?: string | null;
  bankName?: string | null;
  bankAccount?: string | null;
  bankIfsc?: string | null;
}

const NAVY = '#1f3a5f';
const ACCENT = '#e8782a';
const BLUE = '#2a6fc9';
const INK = '#1a2330';
const DIM = '#5b6675';
const RULE = '#c9d0da';
const TOTAL_BG = '#fdf1e6';
const MARGIN = 40;
const BOTTOM = 60;

type Align = 'left' | 'center' | 'right';

interface Ctx {
  doc: PDFKit.PDFDocument;
  company: CompanyLetterhead;
  input: CommercialDocumentPdfInput;
  sym: string;
  regular: string;
  bold: string;
  left: number;
  width: number;
  isPO: boolean;
  isQuotation: boolean;
  title: string;
  partyLabel: string;
}

function r2(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatDate(d: Date): string {
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
}

// Helvetica (built into PDFKit) cannot draw the rupee sign, so a Unicode
// font is used when configured; otherwise the currency is written as "Rs.".
function registerFonts(doc: PDFKit.PDFDocument, company: CompanyLetterhead) {
  const r = company.fontRegularPath;
  const b = company.fontBoldPath;
  if (r && b && fs.existsSync(r) && fs.existsSync(b)) {
    doc.registerFont('Body', r);
    doc.registerFont('BodyBold', b);
    return { regular: 'Body', bold: 'BodyBold', unicode: true };
  }
  return { regular: 'Helvetica', bold: 'Helvetica-Bold', unicode: false };
}

function setFont(c: Ctx, bold: boolean, size: number, color: string) {
  c.doc.font(bold ? c.bold : c.regular).fontSize(size).fillColor(color);
}

/** Draws text and returns the y coordinate just below it. */
function text(
  c: Ctx,
  value: string,
  x: number,
  y: number,
  width: number,
  opts: { bold?: boolean; size?: number; color?: string; align?: Align; italic?: boolean } = {},
): number {
  setFont(c, Boolean(opts.bold), opts.size ?? 8.5, opts.color ?? DIM);
  const align = opts.align ?? 'left';
  const h = c.doc.heightOfString(value, { width, align });
  c.doc.text(value, x, y, { width, align });
  return y + h;
}

function heightOf(c: Ctx, value: string, bold: boolean, size: number, width: number): number {
  setFont(c, bold, size, INK);
  return c.doc.heightOfString(value, { width });
}

function money(c: Ctx, value: number): string {
  const sign = value < 0 ? '-' : '';
  const body = Math.abs(value).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}${c.sym}${body}`;
}

function stateName(value: string): string {
  return value.replace(/^\s*\d+\s*-?\s*/, '').trim().toLowerCase();
}

/** CGST + SGST applies only when the party's state matches the company's. */
function isIntrastate(c: Ctx): boolean {
  const partyState = c.input.partyState;
  if (!partyState) return false;
  return stateName(partyState) === stateName(c.company.state);
}

function lineAmount(item: DocumentLineItem): number {
  return r2(item.quantity * item.pricePerUnit);
}

function computeTotals(input: CommercialDocumentPdfInput) {
  let subTotal = 0;
  let tax = 0;
  for (const item of input.lineItems) {
    const amount = lineAmount(item);
    subTotal += amount;
    tax += r2((amount * (item.gstRate ?? 0)) / 100);
  }
  subTotal = r2(subTotal);
  tax = r2(tax);
  const total = r2(subTotal + tax + (input.shipping || 0) - (input.advancePaid || 0));
  return { subTotal, tax, total };
}

/** Vertical space reserved at the bottom of each page for the footer line. */
const FOOTER_RESERVE = 36;

/** Starts a new page when `needed` points do not fit below `y`. */
function ensureSpace(c: Ctx, y: number, needed: number): number {
  if (y + needed <= c.doc.page.height - BOTTOM - FOOTER_RESERVE) return y;
  c.doc.addPage();
  return MARGIN;
}

interface Line {
  v: string;
  bold?: boolean;
  size?: number;
  color?: string;
}

function linesHeight(c: Ctx, lines: Line[], width: number): number {
  return lines.reduce((sum, l) => sum + heightOf(c, l.v, Boolean(l.bold), l.size ?? 8.5, width) + 3, 0);
}

function drawLines(c: Ctx, lines: Line[], x: number, y: number, width: number): number {
  let cy = y;
  for (const l of lines) {
    cy = text(c, l.v, x, cy, width, { bold: l.bold, size: l.size, color: l.color }) + 3;
  }
  return cy;
}

/** Keeps only label/value rows that have a value to show. */
function kvRows(rows: [string, string][]): [string, string][] {
  return rows.filter(([, v]) => v && v.trim() !== '');
}

function drawKv(c: Ctx, rows: [string, string][], x: number, y: number, width: number, labelW: number): number {
  let cy = y;
  for (const [label, value] of rows) {
    const top = cy;
    text(c, label, x, top, labelW, { bold: true, size: 8, color: DIM });
    cy = text(c, value, x + labelW, top, width - labelW, { size: 8.5, color: INK }) + 3;
  }
  return cy;
}

function renderHeader(c: Ctx, y: number): number {
  const { company, input, left, width } = c;
  const hasLogo = Boolean(company.logoPath && fs.existsSync(company.logoPath));
  const logoH = 46;
  if (hasLogo) {
    try {
      c.doc.image(company.logoPath!, left, y, { height: logoH });
    } catch {
      /* unreadable image: fall back to a text-only header */
    }
  }

  // The logo already carries the company name, so only the address block is
  // drawn here, starting just to the right of the logo.
  // Company details sit directly below the logo, aligned to the left margin.
  const logoBottom = y + (hasLogo ? logoH : 0);
  const leftW = width * 0.55;
  const detailsBottom = drawLines(
    c,
    [
      { v: company.address, color: DIM },
      { v: `GSTIN: ${company.gstin}`, color: DIM },
      { v: `Drug Licence: ${company.drugLicence}`, color: DIM },
      { v: [company.email, company.phone].filter(Boolean).join(' · '), color: DIM },
    ],
    left,
    logoBottom + 6,
    leftW,
  );

  const badgeW = 175;
  const badgeH = 26;
  const badgeX = left + width - badgeW;
  c.doc.roundedRect(badgeX, y, badgeW, badgeH, 4).lineWidth(1.5).strokeColor(ACCENT).stroke();
  text(c, c.title, badgeX, y + 7, badgeW, { bold: true, size: 12, color: ACCENT, align: 'center' });

  const intra = isIntrastate(c);
  const supplyNote = `${intra ? 'Intrastate' : 'Interstate'} supply · GST applicable`;
  let my = text(c, supplyNote.toUpperCase(), left, y + badgeH + 4, width, {
    bold: true,
    size: 6.5,
    color: ACCENT,
    align: 'right',
  }) + 2;

  const metaRows = kvRows([
    ['No.', input.docNumber],
    ['Date', formatDate(input.createdAt)],
    ['Valid until', input.dueDate || ''],
    ['Prepared by', input.preparedBy || ''],
  ]);
  for (const [label, value] of metaRows) {
    text(c, label, left + width - 205, my, 90, { size: 8, color: DIM });
    my = text(c, value, left + width - 115, my, 115, {
      size: 8.5,
      color: INK,
      align: 'right',
      bold: label === 'No.',
    });
  }

  const ruleY = Math.max(detailsBottom, my) + 8;
  c.doc.strokeColor(NAVY).lineWidth(1.2).moveTo(left, ruleY).lineTo(left + width, ruleY).stroke();
  return ruleY + 10;
}

const TERM_LABEL_W = 72;

function renderParties(c: Ctx, y: number): number {
  const { input, left, width } = c;
  const gap = 12;
  const pad = 10;
  const colW = (width - gap) / 2;
  const innerW = colW - pad * 2;

  const partyLines: Line[] = [
    { v: c.partyLabel, bold: true, size: 7.5, color: ACCENT },
    { v: input.partyName, bold: true, size: 10, color: INK },
    { v: input.partyAddress || '', color: DIM },
    { v: input.partyGstin ? `GSTIN: ${input.partyGstin}` : '', color: DIM },
    { v: input.partyState ? `State: ${input.partyState}` : '', color: DIM },
    { v: input.partyEmail ? `Email: ${input.partyEmail}` : '', color: DIM },
  ].filter((l) => l.v !== '');

  // Commercial terms: label/value rows, each shown only when filled in.
  const termRows = kvRows([
    ['Payment', input.paymentTerms || ''],
    ['Delivery', input.deliveryTerms || ''],
    ['Price basis', input.priceBasis || ''],
    ['Samples', input.samplesTerms || ''],
    ['Documents', input.documentsOnOrder || ''],
  ]);
  const termsHeadingH = heightOf(c, 'COMMERCIAL TERMS — THIS OFFER', true, 7.5, innerW) + 6;
  const termsBodyH = termRows.reduce(
    (sum, [, v]) => sum + heightOf(c, v, false, 8.5, innerW - TERM_LABEL_W) + 3,
    0,
  );

  const contentH = Math.max(linesHeight(c, partyLines, innerW), termsHeadingH + termsBodyH);
  const boxH = contentH + pad * 2;
  const top = ensureSpace(c, y, boxH);

  c.doc.rect(left, top, colW, boxH).lineWidth(0.8).strokeColor(RULE).stroke();
  c.doc.rect(left, top, colW, 2).fill(ACCENT);
  drawLines(c, partyLines, left + pad, top + pad, innerW);

  const tx = left + colW + gap;
  c.doc.rect(tx, top, colW, boxH).lineWidth(0.8).strokeColor(RULE).stroke();
  c.doc.rect(tx, top, colW, 2).fill(BLUE);
  const termsTop =
    text(c, 'COMMERCIAL TERMS — THIS OFFER', tx + pad, top + pad, innerW, { bold: true, size: 7.5, color: BLUE }) + 6;
  drawKv(c, termRows, tx + pad, termsTop, innerW, TERM_LABEL_W);

  return top + boxH + 10;
}

function renderInfoRow(c: Ctx, y: number): number {
  const { input, left, width } = c;
  const cells: [string, string][] = [
    ['PLACE OF SUPPLY', input.placeOfSupply || input.partyState || '—'],
    ['TAX BASIS', isIntrastate(c) ? 'CGST + SGST · Intrastate' : 'IGST · Interstate'],
    ['CURRENCY', input.currency || '—'],
    ['VALID UNTIL', input.dueDate || '—'],
  ];
  const cellW = width / cells.length;
  const cellH = 38;
  const top = ensureSpace(c, y, cellH);

  c.doc.rect(left, top, width, cellH).lineWidth(0.8).strokeColor(RULE).stroke();
  cells.forEach(([label, value], i) => {
    const cx = left + cellW * i;
    if (i > 0) c.doc.moveTo(cx, top).lineTo(cx, top + cellH).stroke();
    text(c, label, cx + 10, top + 7, cellW - 20, { bold: true, size: 7, color: DIM });
    text(c, value, cx + 10, top + 19, cellW - 20, { size: 9, color: INK });
  });

  return top + cellH;
}

interface Col {
  key: string;
  label: string;
  w: number;
  align: Align;
}

const COLS: Col[] = [
  { key: 'sno', label: '#', w: 0.04, align: 'center' },
  { key: 'desc', label: 'DESCRIPTION OF GOODS', w: 0.28, align: 'left' },
  { key: 'hsn', label: 'HSN', w: 0.08, align: 'center' },
  { key: 'pack', label: 'PACK', w: 0.12, align: 'left' },
  { key: 'lead', label: 'LEAD TIME', w: 0.1, align: 'left' },
  { key: 'qty', label: 'QTY', w: 0.07, align: 'right' },
  { key: 'unit', label: 'UNIT', w: 0.06, align: 'left' },
  { key: 'rate', label: 'RATE', w: 0.1, align: 'right' },
  { key: 'gst', label: 'GST %', w: 0.06, align: 'right' },
  { key: 'amount', label: 'AMOUNT', w: 0.09, align: 'right' },
];

function renderItemRow(c: Ctx, item: DocumentLineItem, index: number, cols: { x: number; w: number }[], y: number): number {
  const cells: string[] = [
    String(index + 1),
    item.name,
    item.hsnSac || '',
    item.pack || '',
    item.leadTime || '',
    String(item.quantity),
    item.unit || '',
    money(c, item.pricePerUnit),
    item.gstRate != null ? `${item.gstRate}` : '',
    money(c, lineAmount(item)),
  ];
  const pad = 4;
  let rowH = 0;
  cells.forEach((value, i) => {
    const bold = COLS[i].key === 'desc';
    rowH = Math.max(rowH, heightOf(c, value, bold, 8.5, cols[i].w - pad * 2));
  });
  cells.forEach((value, i) => {
    text(c, value, cols[i].x + pad, y + 5, cols[i].w - pad * 2, {
      bold: COLS[i].key === 'desc',
      size: 8.5,
      color: INK,
      align: COLS[i].align,
    });
  });
  return y + rowH + 10;
}

function renderItems(c: Ctx, y: number): number {
  const { input, left, width } = c;
  const xs: { x: number; w: number }[] = [];
  let cx = left;
  for (const col of COLS) {
    const w = width * col.w;
    xs.push({ x: cx, w });
    cx += w;
  }

  const headH = 20;
  let top = ensureSpace(c, y, headH + 30);
  c.doc.rect(left, top, width, headH).fill(NAVY);
  COLS.forEach((col, i) => {
    text(c, col.label, xs[i].x + 4, top + 6, xs[i].w - 8, { bold: true, size: 7.5, color: '#ffffff', align: col.align });
  });
  top += headH;

  input.lineItems.forEach((item, i) => {
    const rowTop = ensureSpace(c, top, 40);
    if (rowTop !== top) {
      top = rowTop;
    }
    const next = renderItemRow(c, item, i, xs, top);
    c.doc.moveTo(left, next).lineTo(left + width, next).lineWidth(0.5).strokeColor(RULE).stroke();
    top = next;
  });

  return top;
}

function renderSummary(c: Ctx, y: number): number {
  const { input, left, width } = c;
  const { subTotal, tax, total } = computeTotals(input);
  const intra = isIntrastate(c);
  const leftW = width * 0.55;
  const boxW = width * 0.42;
  const boxX = left + width - boxW;

  const rateRows: [string, number][] = intra
    ? [
        ['CGST', tax / 2],
        ['SGST', tax / 2],
      ]
    : [['IGST', tax]];
  const rows: [string, number][] = [
    ['Subtotal', subTotal],
    ...rateRows,
  ];
  if (input.shipping) rows.push(['Shipping', input.shipping]);
  if (input.advancePaid) rows.push(['Advance paid', -input.advancePaid]);

  const rowH = 16;
  const boxH = rows.length * rowH + 42;
  const top = ensureSpace(c, y, Math.max(boxH, 120));

  let ly = text(c, 'Amount in words', left, top, leftW, { bold: true, size: 8, color: INK });
  ly = text(c, amountInWords(total, currencyWordLabel(input.currency || '₹')), left, ly + 3, leftW, {
    size: 8.5,
    color: DIM,
  });

  let ry = top;
  rows.forEach(([label, value]) => {
    text(c, label, boxX + 4, ry, boxW * 0.5, { size: 9, color: DIM });
    text(c, money(c, value), boxX + boxW * 0.5, ry, boxW * 0.5 - 4, { size: 9, color: INK, align: 'right' });
    ry += rowH;
  });

  const totalH = 30;
  c.doc.rect(boxX, ry + 2, boxW, totalH).fill(TOTAL_BG);
  text(c, c.isPO ? 'Order total' : c.isQuotation ? 'Quotation total' : 'Proforma total', boxX + 10, ry + 11, boxW * 0.5, { bold: true, size: 10, color: INK });
  text(c, money(c, total), boxX + boxW * 0.45, ry + 9, boxW * 0.55 - 10, { bold: true, size: 13, color: ACCENT, align: 'right' });

  return Math.max(ly, ry + 2 + totalH) + 10;
}

function renderNotes(c: Ctx, y: number): number {
  const { company, input, left, width } = c;
  const top = ensureSpace(c, y, 110);
  let cy = top;

  // Bank details come only from the document (entered per PI/PO); empty rows are omitted.
  const bankRows: [string, string][] = kvRows([
    ['Bank', input.bankName || ''],
    ['A/c No.', input.bankAccount || ''],
    ['IFSC', input.bankIfsc || ''],
    ['SWIFT', company.bankSwift || ''],
  ]);
  if (bankRows.length) {
    cy = text(c, 'Bank details for payment', left, cy, width, { bold: true, size: 8.5, color: INK }) + 3;
    cy = drawKv(c, bankRows, left, cy, width * 0.5, 60) + 6;
  }

  const termLines = (input.termsAndConditions || '')
    .split('\n')
    .map((t) => t.trim())
    .filter((t) => t !== '');
  if (termLines.length) {
    cy = text(c, 'Terms and conditions', left, cy, width, { bold: true, size: 8.5, color: INK }) + 3;
    termLines.forEach((line, i) => {
      cy = text(c, `${i + 1}. ${line}`, left, cy, width, { size: 8, color: DIM }) + 2;
    });
    cy += 4;
  }

  if (input.notes) {
    cy = text(c, 'Notes', left, cy, width, { bold: true, size: 8.5, color: INK }) + 3;
    cy = text(c, input.notes, left, cy, width, { size: 8.5, color: DIM }) + 6;
  }

  c.doc.moveTo(left, cy).lineTo(left + width, cy).dash(2, { space: 2 }).lineWidth(0.5).strokeColor(RULE).stroke();
  c.doc.undash();
  return cy + 8;
}

function renderSignature(c: Ctx, y: number) {
  const { company, left, width } = c;
  const blockW = 170;
  const x = left + width - blockW;
  const top = ensureSpace(c, y, 90);

  text(c, `For ${company.name}`, x, top, blockW, { bold: true, size: 9, color: INK, align: 'right' });

  const hasSig = Boolean(company.signaturePath && fs.existsSync(company.signaturePath));
  if (hasSig) {
    try {
      c.doc.image(company.signaturePath!, x + blockW - 110, top + 14, { height: 36 });
    } catch {
      /* unreadable image: leave a blank signing space */
    }
  }

  const lineY = top + 56;
  c.doc.moveTo(x, lineY).lineTo(x + blockW, lineY).lineWidth(0.8).strokeColor(INK).stroke();
  text(c, 'Authorised signatory', x, lineY + 4, blockW, { size: 8, color: DIM, align: 'right' });
}

function drawFooters(c: Ctx) {
  const range = c.doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    c.doc.switchToPage(i);
    // Footer lives inside the bottom margin. PDFKit starts a new page whenever
    // text lands in that margin, so its bottom margin is zeroed while drawing.
    const savedBottom = c.doc.page.margins.bottom;
    c.doc.page.margins.bottom = 0;
    const footerY = c.doc.page.height - 36;
    c.doc.moveTo(c.left, footerY - 6).lineTo(c.left + c.width, footerY - 6).lineWidth(0.5).strokeColor(RULE).stroke();
    text(c, 'Computer-generated commercial document.', c.left, footerY, c.width - 60, { size: 7, color: DIM });
    text(c, `Page ${i + 1} of ${range.count}`, c.left + c.width - 60, footerY, 60, { size: 7, color: DIM, align: 'right' });
    c.doc.page.margins.bottom = savedBottom;
  }
}

export function renderCommercialDocumentPdf(
  input: CommercialDocumentPdfInput,
  company: CompanyLetterhead,
): Promise<Buffer> {
  const isPO = input.type === CommercialDocType.PURCHASE_ORDER;
  const isQuotation = input.type === CommercialDocType.QUOTATION;
  const title = isPO ? 'PURCHASE ORDER' : isQuotation ? 'QUOTATION' : 'PROFORMA INVOICE';
  const partyLabel = isPO ? 'ORDER TO — SUPPLIER' : isQuotation ? 'QUOTE TO — CLIENT' : 'BILL TO — CLIENT';

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: MARGIN, left: MARGIN, right: MARGIN, bottom: BOTTOM },
      bufferPages: true,
      info: { Title: `${title} ${input.docNumber}` },
    });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const fonts = registerFonts(doc, company);
    const rawSym = input.currency || '₹';
    const sym = fonts.unicode || !rawSym.includes('₹') ? rawSym : rawSym.replace('₹', 'Rs. ');

    const c: Ctx = {
      doc,
      company,
      input,
      sym,
      regular: fonts.regular,
      bold: fonts.bold,
      left: doc.page.margins.left,
      width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
      isPO,
      isQuotation,
      title,
      partyLabel,
    };

    let y = renderHeader(c, MARGIN);
    y = renderParties(c, y);
    y = renderInfoRow(c, y);
    y = renderItems(c, y + 6);
    y = renderSummary(c, y + 10);
    y = renderNotes(c, y);
    renderSignature(c, y + 8);
    drawFooters(c);

    doc.end();
  });
}
