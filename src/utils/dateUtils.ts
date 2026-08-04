export function parseDateStringToMs(dateStr: string | undefined | null): number {
  if (!dateStr) return Infinity;
  const str = dateStr.trim();
  if (!str || str === '-') return Infinity;

  // Try standard Date parsing first
  const standardMs = Date.parse(str);
  if (!isNaN(standardMs)) return standardMs;

  // Custom parsing for Indonesian/English date formats e.g. "10 Jan 2026", "5 Agu 2026", "12 Mei 2026"
  const parts = str.split(/[\s\-\/]+/);
  if (parts.length >= 3) {
    const day = parseInt(parts[0], 10);
    const monthStr = parts[1].toLowerCase();
    const year = parseInt(parts[2], 10);

    const monthMap: Record<string, number> = {
      jan: 0, januari: 0,
      feb: 1, februari: 1,
      mar: 2, maret: 2,
      apr: 3, april: 3,
      mei: 4, may: 4,
      jun: 5, juni: 5,
      jul: 6, juli: 6,
      agu: 7, ags: 7, aug: 7, agustus: 7,
      sep: 8, september: 8,
      okt: 9, oct: 9, oktober: 9,
      nov: 10, november: 10,
      des: 11, dec: 11, desember: 11
    };

    const month = monthMap[monthStr] ?? -1;
    if (!isNaN(day) && !isNaN(year) && month !== -1) {
      return new Date(year, month, day).getTime();
    }
  }

  return Infinity;
}

const MONTH_NAMES_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export function getShipmentMonthYearKey(shipment: { monthAta?: string; yearAta?: string; eta?: string }): { key: string; year: string; monthIndex: number } {
  let year = shipment.yearAta ? shipment.yearAta.trim() : '';
  let monthStr = shipment.monthAta ? shipment.monthAta.trim() : '';

  let monthIndex = -1;

  if (monthStr) {
    // If monthStr is number like "01", "1", "07"
    const num = parseInt(monthStr, 10);
    if (!isNaN(num) && num >= 1 && num <= 12) {
      monthIndex = num - 1;
    } else {
      // String like "Jan", "Feb"
      const lower = monthStr.toLowerCase();
      const monthMap: Record<string, number> = {
        jan: 0, januari: 0, feb: 1, februari: 1, mar: 2, maret: 2,
        apr: 3, april: 3, mei: 4, may: 4, jun: 5, juni: 5,
        jul: 6, juli: 6, agu: 7, ags: 7, aug: 7, agustus: 7,
        sep: 8, september: 8, okt: 9, oct: 9, oktober: 9,
        nov: 10, november: 10, des: 11, dec: 11, desember: 11
      };
      if (lower in monthMap) monthIndex = monthMap[lower];
    }
  }

  // Fallback to parsing ETA if monthIndex or year is missing
  if ((monthIndex === -1 || !year) && shipment.eta) {
    const parts = shipment.eta.trim().split(/[\s\-\/]+/);
    if (parts.length >= 3) {
      if (!year && !isNaN(parseInt(parts[2], 10))) {
        year = parts[2];
      }
      if (monthIndex === -1) {
        const mStr = parts[1].toLowerCase();
        const monthMap: Record<string, number> = {
          jan: 0, januari: 0, feb: 1, februari: 1, mar: 2, maret: 2,
          apr: 3, april: 3, mei: 4, may: 4, jun: 5, juni: 5,
          jul: 6, juli: 6, agu: 7, ags: 7, aug: 7, agustus: 7,
          sep: 8, september: 8, okt: 9, oct: 9, oktober: 9,
          nov: 10, november: 10, des: 11, dec: 11, desember: 11
        };
        if (mStr in monthMap) monthIndex = monthMap[mStr];
      }
    }
  }

  if (!year) year = '2026';
  if (monthIndex === -1) monthIndex = 0;

  const paddedMonth = String(monthIndex + 1).padStart(2, '0');
  return {
    key: `${year}-${paddedMonth}`,
    year,
    monthIndex
  };
}

export function formatMonthYearLabel(monthYearKey: string): string {
  const parts = monthYearKey.split('-');
  if (parts.length === 2) {
    const year = parts[0];
    const monthNum = parseInt(parts[1], 10);
    if (!isNaN(monthNum) && monthNum >= 1 && monthNum <= 12) {
      return `${MONTH_NAMES_ID[monthNum - 1]} ${year}`;
    }
  }
  return monthYearKey;
}

