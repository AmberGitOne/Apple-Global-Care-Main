// Maps the handful of currency symbols the legacy screens use (see
// purchasing.html / finance.html) to the plural word used in "Amount in
// words" lines, e.g. "$" -> "Dollars", "₹" -> "Rupees".
const CURRENCY_WORDS: Record<string, string> = {
  $: 'Dollars',
  '€': 'Euros',
  '£': 'Pounds',
  '₹': 'Rupees',
  '¥': 'Yen',
};

export function currencyWordLabel(symbol: string): string {
  return CURRENCY_WORDS[symbol] ?? 'Units';
}
