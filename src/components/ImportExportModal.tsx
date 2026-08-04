import React, { useState } from 'react';
import { 
  FileSpreadsheet, 
  Upload, 
  Download, 
  RefreshCw, 
  X, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';
import Papa from 'papaparse';
import { Shipment } from '../types';
import { parseCSVLine } from '../data/initialData';

interface ImportExportModalProps {
  shipments: Shipment[];
  onImportShipments: (newShipments: Shipment[], mode: 'append' | 'replace') => void;
  onResetData: () => void;
  onClose: () => void;
  onOpenGoogleSheets?: () => void;
}

export const ImportExportModal: React.FC<ImportExportModalProps> = ({
  shipments,
  onImportShipments,
  onResetData,
  onClose,
  onOpenGoogleSheets
}) => {
  const [parsedPreview, setParsedPreview] = useState<Shipment[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    Papa.parse(file, {
      complete: (results) => {
        const rows = results.data as string[][];
        if (rows.length <= 1) {
          alert('File CSV kosong atau tidak valid.');
          return;
        }

        const items: Shipment[] = [];
        for (let i = 1; i < rows.length; i++) {
          const cols = rows[i];
          if (!cols || !cols[0] || cols[0] === 'MJOB') continue;

          let mode: 'FCL' | 'LCL' | 'AIR' = 'FCL';
          const rawMode = (cols[3] || '').toUpperCase();
          if (rawMode.includes('AIR')) mode = 'AIR';
          else if (rawMode.includes('LCL')) mode = 'LCL';

          items.push({
            id: cols[0] + '_' + Date.now() + '_' + i,
            mjob: cols[0] || '',
            customer: cols[1] || '',
            cso: cols[2] || 'ELSA',
            mode: mode,
            pibAju: cols[4] || '',
            typeBc: cols[5] || 'BC 2.0',
            mblMawb: cols[6] || '',
            hblHawb: cols[7] || '',
            liner: cols[8] || '',
            etd: cols[9] || '',
            eta: cols[10] || '',
            paymentLiner: cols[11] || '',
            doReady: cols[12] || '',
            doExpired: cols[13] || '',
            paymentDepoWhs: cols[14] || '',
            depoContainerWarehouse: cols[15] || '',
            containerNo: cols[16] || '',
            c20: parseInt(cols[17] || '0', 10) || 0,
            c40: parseInt(cols[18] || '0', 10) || 0,
            cbm: cols[19] || '0,000',
            kgs: cols[20] || '0,0',
            portPlp: cols[21] || '',
            pibCreated: cols[22] || '',
            pibRespon: cols[23] || '',
            eirReady: cols[24] || '',
            planDelivery: cols[25] || '',
            deliveryDate: cols[26] || '',
            eorDate: cols[27] || '',
            condition: cols[28] || 'AV',
            fillingEorMap: cols[29] || '',
            statusJob: cols[30] || 'MJOB CREATED',
            statusAta: cols[31] || '',
            monthAta: cols[32] || '',
            yearAta: cols[33] || '',
            statusArrival: cols[34] || '',
            statusPaymentLiner: cols[35] || '',
            statusInvoiceDo: cols[36] || '',
            statusDo: cols[37] || '',
            agingDoProcessDays: cols[38] || 0,
            statusPaymentDepoWhs: cols[39] || '',
            statusInvoiceDepo: cols[40] || '',
            statusSppb: cols[41] || '',
            statusEir: cols[42] || '',
            statusDelivery: cols[43] || '',
            monthDelivery: cols[44] || '',
            statusInvoiceStorage: cols[45] || '',
            statusEor: cols[46] || '',
            agingEorDays: cols[47] || 0,
            statusShipment: cols[48] || '',
            invoiceAgency: cols[49] || '',
            invoiceLiner: cols[50] || '',
            invoiceDepo: cols[51] || '',
            invoiceStorage: cols[52] || '',
            readyToBilling: cols[53] || '',
            agingReadyBillingDays: cols[54] || 0,
            submitPi: cols[55] || '',
            agingProcessSubmitPiDays: cols[56] || 0,
            statusInvoice: cols[57] || 'WAITING INVOICE'
          });
        }

        setParsedPreview(items);
      },
      error: (error) => {
        alert('Gagal membaca CSV: ' + error.message);
      }
    });
  };

  const handleApplyImport = () => {
    if (parsedPreview.length === 0) return;
    onImportShipments(parsedPreview, importMode);
    alert(`Berhasil mengimpor ${parsedPreview.length} data shipment.`);
    onClose();
  };

  const handleExportCSV = () => {
    const csv = Papa.unparse(shipments.map(s => ({
      MJOB: s.mjob,
      CUSTOMER: s.customer,
      CSO: s.cso,
      MODE: s.mode,
      'PIB AJU': s.pibAju,
      'TYPE BC': s.typeBc,
      'MBL/MAWB': s.mblMawb,
      'HBL/HAWB': s.hblHawb,
      'LINER': s.liner,
      ETD: s.etd,
      ETA: s.eta,
      'PRE ALERT': s.preAlert,
      'PAYMENT LINER': s.paymentLiner,
      'DO READY': s.doReady,
      'DO EXPIRED': s.doExpired,
      'PAYMENT DEPO/WHS': s.paymentDepoWhs,
      'DEPO CONTAINER / WAREHOUSE': s.depoContainerWarehouse,
      'CONTAINER NO': s.containerNo,
      '20': s.c20,
      '40': s.c40,
      CBM: s.cbm,
      KGS: s.kgs,
      'PORT/PLP': s.portPlp,
      'PIB CREATED': s.pibCreated,
      'PIB RESPON': s.pibRespon,
      'EIR READY': s.eirReady,
      'PLAN DELIVERY': s.planDelivery,
      'DELIVERY DATE': s.deliveryDate,
      'EOR DATE': s.eorDate,
      CONDITION: s.condition,
      'FILLING EOR MAP': s.fillingEorMap,
      'STATUS JOB': s.statusJob,
      'STATUS ATA': s.statusAta,
      'MONTH ATA': s.monthAta,
      'YEAR ATA': s.yearAta,
      'STATUS ARRIVAL': s.statusArrival,
      'STATUS PAYMENT LINER': s.statusPaymentLiner,
      'STATUS INVOICE DO': s.statusInvoiceDo,
      'STATUS DO': s.statusDo,
      'AGING DO PROCESS (DAYS)': s.agingDoProcessDays,
      'STATUS PAYMENT DEPO/WHS': s.statusPaymentDepoWhs,
      'STATUS INVOICE DEPO': s.statusInvoiceDepo,
      'STATUS SPPB': s.statusSppb,
      'STATUS EIR': s.statusEir,
      'STATUS DELIVERY': s.statusDelivery,
      'MONTH DELIVERY': s.monthDelivery,
      'STATUS INVOICE STORAGE': s.statusInvoiceStorage,
      'STATUS EOR': s.statusEor,
      'AGING EOR (DAYS)': s.agingEorDays,
      'STATUS SHIPMENT': s.statusShipment,
      'INVOICE AGENCY': s.invoiceAgency,
      'INVOICE LINER': s.invoiceLiner,
      'INVOICE DEPO': s.invoiceDepo,
      'INVOICE STORAGE': s.invoiceStorage,
      'READY TO BILLING': s.readyToBilling,
      'AGING READY BILLING (DAYS)': s.agingReadyBillingDays,
      'SUBMIT PI': s.submitPi,
      'AGING PROCESS SUBMIT PI (DAYS)': s.agingProcessSubmitPiDays,
      'STATUS INVOICE': s.statusInvoice
    })));

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Shipment_Data_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600 border border-emerald-100">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Import & Export Data CSV</h2>
              <p className="text-xs text-slate-500">
                Unggah file CSV baru atau unduh seluruh data shipment logistik terkini
              </p>
            </div>
          </div>

          <button
            onClick={onResetData}
            className="px-3.5 py-2 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-xl border border-rose-200 text-xs font-semibold flex items-center space-x-1.5 transition"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reset ke Master Sample Data</span>
          </button>
        </div>

        {/* Google Sheets Integration Banner */}
        {onOpenGoogleSheets && (
          <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 p-5 rounded-2xl text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4 border border-emerald-500/30">
            <div className="flex items-center space-x-3.5">
              <div className="p-3 bg-white/10 rounded-xl border border-white/20">
                <FileSpreadsheet className="w-6 h-6 text-emerald-300" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-sm font-bold text-white">Integrasi Google Sheets Terhubung</h3>
                  <span className="bg-emerald-500/20 text-emerald-300 text-[10px] px-2 py-0.5 rounded-full font-bold border border-emerald-500/30">
                    Live Cloud Sync
                  </span>
                </div>
                <p className="text-xs text-emerald-200/80 mt-0.5">
                  Ekspor & Impor data shipment secara real-time langsung ke Google Drive & Google Sheets Anda.
                </p>
              </div>
            </div>

            <button
              onClick={onOpenGoogleSheets}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-5 py-2.5 rounded-xl shadow-md transition flex items-center justify-center space-x-2 cursor-pointer whitespace-nowrap self-start md:self-auto"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Buka Google Sheets Sync</span>
            </button>
          </div>
        )}

        {/* Action Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Upload Box */}
          <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 bg-slate-50/50 hover:bg-slate-50 transition flex flex-col items-center justify-center text-center">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-full mb-3">
              <Upload className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 mb-1">Unggah File CSV Shipment</h3>
            <p className="text-xs text-slate-500 mb-4 max-w-xs">
              Pilih file CSV dengan 58 kolom standar sesuai format CJ Logistics
            </p>

            <label className="cursor-pointer bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition shadow-sm">
              <span>Pilih File CSV</span>
              <input 
                type="file" 
                accept=".csv" 
                onChange={handleFileUpload} 
                className="hidden" 
              />
            </label>

            {fileName && (
              <span className="mt-3 text-xs font-mono font-medium text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200">
                📄 {fileName} ({parsedPreview.length} baris terdeteksi)
              </span>
            )}
          </div>

          {/* Export Box */}
          <div className="border border-slate-200 rounded-2xl p-6 bg-white flex flex-col items-center justify-center text-center shadow-sm">
            <div className="p-3 bg-purple-50 text-purple-600 rounded-full mb-3">
              <Download className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 mb-1">Export Data CSV</h3>
            <p className="text-xs text-slate-500 mb-4 max-w-xs">
              Unduh seluruh ({shipments.length}) data shipment terdaftar saat ini dalam format CSV standar
            </p>

            <button
              onClick={handleExportCSV}
              className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs px-5 py-2.5 rounded-xl transition flex items-center space-x-2 cursor-pointer shadow-md"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Download File CSV ({shipments.length} Baris)</span>
            </button>
          </div>
        </div>

        {/* Preview Section if Parsed */}
        {parsedPreview.length > 0 && (
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h4 className="text-xs font-bold text-slate-900">
                  Pratinjau Hasil Import CSV ({parsedPreview.length} Baris Data)
                </h4>
              </div>

              <div className="flex items-center space-x-3 text-xs">
                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="importMode"
                    checked={importMode === 'append'}
                    onChange={() => setImportMode('append')}
                    className="text-blue-600"
                  />
                  <span>Tambahkan ke Data Lama</span>
                </label>

                <label className="flex items-center space-x-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="importMode"
                    checked={importMode === 'replace'}
                    onChange={() => setImportMode('replace')}
                    className="text-blue-600"
                  />
                  <span className="text-rose-600 font-semibold">Gantikan Seluruh Data</span>
                </label>
              </div>
            </div>

            {/* Preview Table */}
            <div className="overflow-x-auto max-h-60 rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 border-b border-slate-200 font-bold">
                    <th className="py-2 px-3">MJOB</th>
                    <th className="py-2 px-3">CUSTOMER</th>
                    <th className="py-2 px-3">MODE</th>
                    <th className="py-2 px-3">CONTAINER</th>
                    <th className="py-2 px-3">STATUS INVOICE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {parsedPreview.slice(0, 10).map((row, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono font-bold text-blue-700">{row.mjob}</td>
                      <td className="py-2 px-3">{row.customer}</td>
                      <td className="py-2 px-3 font-bold">{row.mode}</td>
                      <td className="py-2 px-3 font-mono text-[11px]">{row.containerNo || '-'}</td>
                      <td className="py-2 px-3">{row.statusInvoice}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-500">
                Menampilkan 10 dari {parsedPreview.length} baris terdeteksi.
              </span>
              <button
                onClick={handleApplyImport}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2 rounded-xl transition shadow-md cursor-pointer"
              >
                Konfirmasi Impor Data
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
