export const SERVICE_TVA_RATE = 0.19;

function roundCurrency(amount: number) {
  return Math.round(amount * 100) / 100;
}

export function serviceTtcToHt(amountTtc: number | null | undefined) {
  if (amountTtc === null || amountTtc === undefined) {
    return null;
  }

  return roundCurrency(amountTtc / (1 + SERVICE_TVA_RATE));
}

export function serviceHtToTtc(amountHt: number | null | undefined) {
  if (amountHt === null || amountHt === undefined) {
    return null;
  }

  return roundCurrency(amountHt * (1 + SERVICE_TVA_RATE));
}

export function formatDzd(amount: number | null | undefined) {
  if (amount === null || amount === undefined) {
    return "-";
  }

  return `${amount.toLocaleString("fr-FR", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })} DZD`;
}
