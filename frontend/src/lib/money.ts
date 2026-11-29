/** US dollars; tiny amounts (under a cent) keep 4 decimals so they don't all read "$0.00". */
export const usd = (value: number) =>
  value < 0.01 && value > 0
    ? `$${value.toFixed(4)}`
    : value.toLocaleString(undefined, { style: 'currency', currency: 'USD', minimumFractionDigits: 2 })
