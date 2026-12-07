import { numberToWords, amountInWords } from './number-to-words';

describe('numberToWords', () => {
  it('converts a simple hundreds value, matching the legacy PO style', () => {
    // The legacy PO PDF renders "Eight Hundred Dollars only" for $800 — see
    // backend/PO and PI/Purchase Order Apple Globalcare.pdf.
    expect(numberToWords(800)).toBe('Eight Hundred');
  });

  it('converts zero', () => {
    expect(numberToWords(0)).toBe('Zero');
  });

  it('converts thousands', () => {
    expect(numberToWords(1240)).toBe('One Thousand Two Hundred Forty');
  });

  it('converts millions', () => {
    expect(numberToWords(1_500_000)).toBe('One Million Five Hundred Thousand');
  });

  it('appends paise/cents when the value has a fractional part', () => {
    expect(numberToWords(1240.5)).toBe('One Thousand Two Hundred Forty and 50/100');
  });

  it('ignores sign (callers pass absolute totals)', () => {
    expect(numberToWords(-800)).toBe('Eight Hundred');
  });
});

describe('amountInWords', () => {
  it('matches the legacy "Eight Hundred Dollars only" phrasing', () => {
    expect(amountInWords(800, 'Dollars')).toBe('Eight Hundred Dollars only');
  });
});
