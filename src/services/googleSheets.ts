import { Shipment } from '../types';

export const SHIPMENT_HEADERS = [
  'MJOB',
  'Customer',
  'CSO',
  'Mode Transportasi',
  'Aju PIB',
  'Jenis BC',
  'MBL / MAWB',
  'HBL / HAWB',
  'Liner / Shipping',
  'ETD',
  'ETA',
  'Terima Pre-Alert',
  'Payment Liner',
  'DO Ready',
  'DO Expired',
  'Payment Depo / WHS',
  'EIR Ready',
  'Plan Delivery',
  'Delivery Realisasi',
  'EOR Date',
  'Status SPPB / Respon',
  'Status DO',
  'Status EOR',
  'Status Delivery',
  'Buat PIB',
  'Respon PIB',
  'Qty 20ft',
  'Qty 40ft',
  'CBM',
  'KGS',
  'Status Invoice',
  'Submit PI',
  'Ready To Billing',
  'Invoice Liner',
  'Invoice Depo',
  'Invoice Storage',
  'Invoice Agency',
  'Map Filling EOR',
  'Kondisi Kontainer',
  'Memo / Catatan'
];

export function extractSpreadsheetId(urlOrId: string): string | null {
  if (!urlOrId) return null;
  const trimmed = urlOrId.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    return match[1];
  }
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export function shipmentToRow(s: Shipment): (string | number)[] {
  return [
    s.mjob || '',
    s.customer || '',
    s.cso || '',
    s.mode || 'FCL',
    s.pibAju || '',
    s.typeBc || 'BC 2.0',
    s.mblMawb || '',
    s.hblHawb || '',
    s.liner || '',
    s.etd || '',
    s.eta || '',
    s.preAlert || '',
    s.paymentLiner || '',
    s.doReady || '',
    s.doExpired || '',
    s.paymentDepoWhs || '',
    s.eirReady || '',
    s.planDelivery || '',
    s.deliveryDate || '',
    s.eorDate || '',
    s.statusSppb || '',
    s.statusDo || '',
    s.statusEor || '',
    s.statusDelivery || '',
    s.pibCreated || '',
    s.pibRespon || '',
    s.c20 || 0,
    s.c40 || 0,
    s.cbm || '',
    s.kgs || '',
    s.statusInvoice || '',
    s.submitPi || '',
    s.readyToBilling || '',
    s.invoiceLiner || '',
    s.invoiceDepo || '',
    s.invoiceStorage || '',
    s.invoiceAgency || '',
    s.fillingEorMap || '',
    s.condition || '',
    s.memo || ''
  ];
}

export function rowToShipment(row: string[], index: number): Shipment {
  const getCol = (idx: number) => (row[idx] ? String(row[idx]).trim() : '');

  let mode: 'FCL' | 'LCL' | 'AIR' = 'FCL';
  const rawMode = getCol(3).toUpperCase();
  if (rawMode.includes('AIR')) mode = 'AIR';
  else if (rawMode.includes('LCL')) mode = 'LCL';

  const mjobVal = getCol(0) || `MJOB_${Date.now()}_${index}`;

  return {
    id: `${mjobVal}_${Date.now()}_${index}`,
    mjob: mjobVal,
    customer: getCol(1),
    cso: getCol(2) || 'CSO',
    mode: mode,
    pibAju: getCol(4),
    typeBc: getCol(5) || 'BC 2.0',
    mblMawb: getCol(6),
    hblHawb: getCol(7),
    liner: getCol(8),
    etd: getCol(9),
    eta: getCol(10),
    preAlert: getCol(11),
    paymentLiner: getCol(12),
    doReady: getCol(13),
    doExpired: getCol(14),
    paymentDepoWhs: getCol(15),
    depoContainerWarehouse: '',
    containerNo: '',
    eirReady: getCol(16),
    planDelivery: getCol(17),
    deliveryDate: getCol(18),
    eorDate: getCol(19),
    statusSppb: getCol(20),
    statusDo: getCol(21),
    statusEor: getCol(22),
    statusDelivery: getCol(23),
    pibCreated: getCol(24),
    pibRespon: getCol(25),
    c20: Number(getCol(26)) || 0,
    c40: Number(getCol(27)) || 0,
    cbm: getCol(28),
    kgs: getCol(29),
    portPlp: '',
    statusJob: 'RUNNING',
    statusAta: '',
    monthAta: '',
    yearAta: '',
    statusArrival: '',
    statusPaymentLiner: '',
    statusInvoiceDo: '',
    agingDoProcessDays: 0,
    statusPaymentDepoWhs: '',
    statusInvoiceDepo: '',
    statusEir: '',
    monthDelivery: '',
    statusInvoiceStorage: '',
    agingEorDays: 0,
    statusShipment: 'ON PROCESS',
    statusInvoice: getCol(30),
    submitPi: getCol(31),
    readyToBilling: getCol(32),
    agingReadyBillingDays: 0,
    agingProcessSubmitPiDays: 0,
    invoiceLiner: getCol(33),
    invoiceDepo: getCol(34),
    invoiceStorage: getCol(35),
    invoiceAgency: getCol(36),
    fillingEorMap: getCol(37),
    condition: getCol(38),
    memo: getCol(39)
  };
}

export async function createGoogleSpreadsheet(
  accessToken: string,
  title: string,
  shipments: Shipment[]
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  const rows = [SHIPMENT_HEADERS, ...shipments.map(shipmentToRow)];

  const response = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        title: title || `Data Shipment Import - ${new Date().toLocaleDateString('id-ID')}`,
      },
      sheets: [
        {
          properties: {
            title: 'Shipments',
            gridProperties: {
              frozenRowCount: 1,
            },
          },
          data: [
            {
              startRow: 0,
              startColumn: 0,
              rowData: rows.map(row => ({
                values: row.map(val => ({
                  userEnteredValue:
                    typeof val === 'number'
                      ? { numberValue: val }
                      : { stringValue: String(val) },
                })),
              })),
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || 'Gagal membuat Google Spreadsheet baru');
  }

  const data = await response.json();
  const spreadsheetId = data.spreadsheetId;
  const spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;

  // Optional: Apply basic header formatting (blue header, bold text)
  try {
    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            repeatCell: {
              range: {
                sheetId: 0,
                startRowIndex: 0,
                endRowIndex: 1,
              },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.09, green: 0.17, blue: 0.32 },
                  textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } },
                },
              },
              fields: 'userEnteredFormat(backgroundColor,textFormat)',
            },
          },
        ],
      }),
    });
  } catch (e) {
    console.warn('Could not apply header formatting:', e);
  }

  return { spreadsheetId, spreadsheetUrl };
}

export async function readGoogleSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  rangeName = 'Shipments!A1:Z5000'
): Promise<Shipment[]> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(rangeName)}`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    // Try fallback to Sheet1 or whole sheet if named sheet fails
    const fallbackUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/A1:Z5000`;
    const fallbackResponse = await fetch(fallbackUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!fallbackResponse.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || 'Gagal membaca data dari Google Spreadsheet');
    }

    const fallbackData = await fallbackResponse.json();
    const rows = fallbackData.values as string[][];
    if (!rows || rows.length <= 1) return [];

    return parseSpreadsheetRows(rows);
  }

  const data = await response.json();
  const rows = data.values as string[][];
  if (!rows || rows.length <= 1) return [];

  return parseSpreadsheetRows(rows);
}

function parseSpreadsheetRows(rows: string[][]): Shipment[] {
  const result: Shipment[] = [];
  // Detect if first row is header
  const startIndex = rows[0][0]?.toUpperCase().includes('MJOB') ? 1 : 0;

  for (let i = startIndex; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0 || !row[0]) continue;
    result.push(rowToShipment(row, i));
  }

  return result;
}

export async function listUserSpreadsheets(accessToken: string): Promise<{ id: string; name: string; modifiedTime: string; webViewLink: string }[]> {
  const query = "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false";
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&orderBy=modifiedTime%20desc&pageSize=20&fields=files(id,name,modifiedTime,webViewLink)`;
  
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || 'Gagal mengambil daftar file Google Sheets');
  }

  const data = await response.json();
  return data.files || [];
}
