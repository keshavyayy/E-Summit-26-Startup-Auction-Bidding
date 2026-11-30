export function formatLakhs(lakhs: number): string {
  const sign = lakhs < 0 ? '-' : '';
  const abs = Math.abs(lakhs);

  if (abs < 100) {
    return `${sign}₹${abs.toLocaleString('en-IN')} Lakh`;
  }

  const crores = Math.floor(abs / 100);
  const remLakhs = abs % 100;

  if (remLakhs === 0) {
    return `${sign}₹${crores.toLocaleString('en-IN')} Cr`;
  }

  return `${sign}₹${crores.toLocaleString('en-IN')} Cr ${remLakhs.toLocaleString('en-IN')} Lakh`;
}

export function formatLakhsCompact(lakhs: number): string {
  const sign = lakhs < 0 ? '-' : '';
  const abs = Math.abs(lakhs);

  if (abs < 100) {
    return `${sign}₹${abs.toLocaleString('en-IN')}L`;
  }

  const crores = Math.floor(abs / 100);
  const remLakhs = abs % 100;

  if (remLakhs === 0) {
    return `${sign}₹${crores.toLocaleString('en-IN')} Cr`;
  }

  return `${sign}₹${crores.toLocaleString('en-IN')} Cr ${remLakhs.toLocaleString('en-IN')}L`;
}

export function formatCroreEquivalent(lakhs: number): string {
  return formatLakhs(lakhs);
}

export function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}
