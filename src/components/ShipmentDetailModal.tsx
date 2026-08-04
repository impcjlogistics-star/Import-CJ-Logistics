import React from 'react';
import { 
  X, 
  Ship, 
  Building2, 
  FileText, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Truck, 
  Box, 
  DollarSign, 
  Edit3,
  Copy,
  AlertCircle
} from 'lucide-react';
import { Shipment } from '../types';

interface ShipmentDetailModalProps {
  shipment: Shipment;
  onClose: () => void;
  onEdit: (shipment: Shipment) => void;
}

export const ShipmentDetailModal: React.FC<ShipmentDetailModalProps> = ({
  shipment,
  onClose,
  onEdit
}) => {

  // Milestones evaluation
  const milestones = [
    { 
      label: '1. MJOB Created', 
      date: shipment.statusAta || shipment.etd || 'Created',
      done: true,
      desc: `Status: ${shipment.statusJob || 'MJOB CREATED'}`
    },
    { 
      label: '2. Arrival at Port', 
      date: shipment.eta || 'N/A',
      done: Boolean(shipment.eta) && shipment.statusArrival !== 'ON VESSEL',
      desc: `${shipment.statusArrival || 'AT PORT'} (${shipment.portPlp || 'Port'})`
    },
    { 
      label: '3. Customs PIB / SPPB', 
      date: shipment.pibRespon || 'N/A',
      done: shipment.pibRespon === 'SPPB' || shipment.statusSppb === 'GET RESPON PIB',
      desc: `Aju: ${shipment.pibAju || '-'} (${shipment.typeBc || 'BC 2.0'})`
    },
    { 
      label: '4. DO Release', 
      date: shipment.doReady || 'N/A',
      done: shipment.statusDo === 'DO READY',
      desc: `DO Expired: ${shipment.doExpired || '-'}`
    },
    { 
      label: '5. Delivery Factory', 
      date: shipment.deliveryDate || shipment.planDelivery || 'N/A',
      done: Boolean(shipment.deliveryDate),
      desc: `Status: ${shipment.statusDelivery || '-'}`
    },
    { 
      label: '6. Empty Return (EOR)', 
      date: shipment.eorDate || 'N/A',
      done: shipment.statusEor === 'EOR DONE',
      desc: `Depo: ${shipment.depoContainerWarehouse || '-'}`
    },
    { 
      label: '7. Submit PI & Billing', 
      date: shipment.submitPi || shipment.readyToBilling || 'N/A',
      done: shipment.statusInvoice?.includes('COMPLETED') || shipment.statusShipment === 'COMPLETE',
      desc: `Invoice: ${shipment.statusInvoice || '-'}`
    }
  ];

  const copyToClipboard = () => {
    const text = `SHIPMENT INFO\nMJOB: ${shipment.mjob}\nCustomer: ${shipment.customer}\nMode: ${shipment.mode}\nMBL: ${shipment.mblMawb}\nContainer: ${shipment.containerNo}\nETA: ${shipment.eta}\nStatus: ${shipment.statusInvoice}`;
    navigator.clipboard.writeText(text);
    alert('Informasi shipment telah disalin ke clipboard.');
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Top Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-blue-600 rounded-xl text-white">
              <Ship className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold font-mono text-white">{shipment.mjob}</h2>
                <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                  shipment.mode === 'FCL' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                  shipment.mode === 'LCL' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}>
                  {shipment.mode}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {shipment.customer} &bull; CSO: <span className="text-slate-200 font-semibold">{shipment.cso}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={copyToClipboard}
              title="Salin Rincian Job"
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                onClose();
                onEdit(shipment);
              }}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Job</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-800">
          {/* Milestone Progress Bar */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-blue-600" />
              <span>Tracking Milestone Progress Import</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2 relative">
              {milestones.map((m, idx) => (
                <div 
                  key={m.label} 
                  className={`p-2.5 rounded-xl border flex flex-col justify-between transition ${
                    m.done 
                      ? 'bg-emerald-50/80 border-emerald-300 text-emerald-900' 
                      : 'bg-white border-slate-200 text-slate-500 opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold truncate">{m.label}</span>
                    {m.done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                  </div>
                  <span className="text-[11px] font-mono font-semibold text-slate-900 block my-1">
                    {m.date}
                  </span>
                  <span className="text-[9px] text-slate-500 truncate" title={m.desc}>
                    {m.desc}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Detailed Info Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Box 1: Shipment & Document Identifiers */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5">
              <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>Dokumen PIB & Pelayaran</span>
                </span>
                <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">
                  {shipment.typeBc || 'BC 2.0'}
                </span>
              </h4>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">PIB AJU</span>
                  <span className="font-mono font-semibold text-slate-900">{shipment.pibAju || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Liner / Carrier</span>
                  <span className="font-semibold text-slate-900">{shipment.liner || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">MBL / MAWB</span>
                  <span className="font-mono font-semibold text-slate-900 truncate block">{shipment.mblMawb || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">HBL / HAWB</span>
                  <span className="font-mono font-semibold text-slate-900 truncate block">{shipment.hblHawb || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Port / Terminal</span>
                  <span className="font-semibold text-slate-900">{shipment.portPlp || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Kondisi Container</span>
                  <span className="font-semibold text-slate-900">{shipment.condition || 'AV'}</span>
                </div>
              </div>
            </div>

            {/* Box 2: Container & Facility Info */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5">
              <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Box className="w-4 h-4 text-emerald-600" />
                  <span>Rincian Kontainer & Depo</span>
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  20': {shipment.c20} | 40': {shipment.c40}
                </span>
              </h4>

              <div className="space-y-2">
                <div>
                  <span className="text-slate-400 block text-[10px]">Nomor Kontainer</span>
                  <div className="font-mono font-bold text-blue-900 bg-slate-50 p-2 rounded-lg border border-slate-200 text-xs break-all">
                    {shipment.containerNo || 'Tidak Ada Nomor Kontainer'}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-slate-400 block text-[10px]">CBM (Volume)</span>
                    <span className="font-semibold text-slate-900">{shipment.cbm || '0,000'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">KGS (Berat)</span>
                    <span className="font-semibold text-slate-900">{shipment.kgs || '0,0'}</span>
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">Depo Container / Warehouse</span>
                  <span className="font-medium text-slate-900 block truncate" title={shipment.depoContainerWarehouse}>
                    {shipment.depoContainerWarehouse || '-'}
                  </span>
                </div>
              </div>
            </div>

            {/* Box 3: Schedules & Delivery Dates */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5">
              <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-amber-600" />
                <span>Jadwal & Logistik Pengiriman</span>
              </h4>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">Terima Pre-alert</span>
                  <span className="font-mono font-medium text-blue-700">{shipment.preAlert || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">ETD (Departure)</span>
                  <span className="font-mono font-medium text-slate-900">{shipment.etd || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">ETA / ATA (Arrival)</span>
                  <span className="font-mono font-bold text-blue-800">{shipment.eta || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">DO Ready / Expired</span>
                  <span className="font-mono text-slate-900">
                    {shipment.doReady || '-'} / <span className="text-rose-600">{shipment.doExpired || '-'}</span>
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Delivery Date</span>
                  <span className="font-mono font-bold text-emerald-700">{shipment.deliveryDate || shipment.planDelivery || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">EOR Date (Return)</span>
                  <span className="font-mono text-slate-900">{shipment.eorDate || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Aging EOR</span>
                  <span className="font-semibold text-slate-900">{shipment.agingEorDays || 0} Hari</span>
                </div>
              </div>
            </div>

            {/* Box 4: Billing & Financial Pipeline */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5">
              <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-purple-600" />
                  <span>Status Billing & Proforma Invoice</span>
                </span>
                <span className="text-[10px] bg-purple-100 text-purple-800 px-2 py-0.5 rounded font-bold">
                  {shipment.statusInvoice}
                </span>
              </h4>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">Submit PI Date</span>
                  <span className="font-mono font-semibold text-slate-900">{shipment.submitPi || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Aging Submit PI</span>
                  <span className="font-semibold text-amber-700">{shipment.agingProcessSubmitPiDays || 0} Hari</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Ready To Billing</span>
                  <span className="font-mono font-semibold text-slate-900">{shipment.readyToBilling || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Aging Ready Billing</span>
                  <span className="font-semibold text-purple-700">{shipment.agingReadyBillingDays || 0} Hari</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Invoice Liner Date</span>
                  <span className="font-mono text-slate-800">{shipment.invoiceLiner || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Invoice Depo Date</span>
                  <span className="font-mono text-slate-800">{shipment.invoiceDepo || '-'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 flex items-center justify-between">
          <div className="text-xs text-slate-500 font-mono">
            MJOB: {shipment.mjob} | ID Internal: {shipment.id}
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
