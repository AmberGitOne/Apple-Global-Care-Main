// Converts a non-negative number (up to the billions) to English words, e.g.
// 800 -> "Eight Hundred", 1240.50 -> "One Thousand Two Hundred Forty and 50/100".
// Mirrors the "Eight Hundred Dollars only" style seen on the legacy PO PDF
// (see backend/PO and PI/Purchase Order Apple Globalcare.pdf).
const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function chunkToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  if (n < 100) return `${TENS[Math.floor(n / 10)]}${n % 10 ? ' ' + ONES[n % 10] : ''}`;
  return `${ONES[Math.floor(n / 100)]} Hundred${n % 100 ? ' ' + chunkToWords(n % 100) : ''}`;
}

export function numberToWords(value: number): string {
  const rounded = Math.round(Math.abs(value) * 100) / 100;
  const whole = Math.floor(rounded);
  const paise = Math.round((rounded - whole) * 100);

  if (whole === 0 && paise === 0) return 'Zero';

  const scales: [number, string][] = [
    [1_000_000_000, 'Billion'],
    [1_000_000, 'Million'],
    [1_000, 'Thousand'],
    [1, ''],
  ];

  let remaining = whole;
  const parts: string[] = [];
  for (const [scale, label] of scales) {
    const chunk = Math.floor(remaining / scale);
    if (chunk > 0) {
      parts.push(`${chunkToWords(chunk)}${label ? ' ' + label : ''}`);
      remaining %= scale;
    }
  }

  let words = parts.join(' ') || 'Zero';
  if (paise > 0) {
    words += ` and ${paise}/100`;
  }
  return words;
}

/** Full "amount in words" line in the same style as the legacy PO. */
export function amountInWords(value: number, currencyLabel: string): string {
  return `${numberToWords(value)} ${currencyLabel} only`;
}
