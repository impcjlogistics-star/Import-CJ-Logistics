import React, { useState, useEffect } from 'react';
import { 
  X, 
  Save, 
  Ship, 
  Calendar, 
  Truck, 
  DollarSign, 
  Layers
} from 'lucide-react';
import { Shipment, ShipmentMode } from '../types';

interface ShipmentFormProps {
  initialData?: Shipment | null;
  onSave: (shipment: Shipment) => void;
  onCancel: () => void;
}

// Helpers for Date Picker conversion (YYYY-MM-DD <-> DD MMM YYYY)
function toIsoDate(dateStr?: string): string {
  if (!dateStr || !dateStr.trim() || dateStr.trim() === '-') return '';
  const trimmed = dateStr.trim();
  // If already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  // Try parsing formats like "10 Jan 2026", "10/01/2026", "2026/01/10"
  const parts = trimmed.split(/[\s\-\/]+/);
  if (parts.length >= 3) {
    let day = parseInt(parts[0], 10);
    let monthStr = parts[1].toLowerCase();
    let year = parseInt(parts[2], 10);

    if (isNaN(day) && !isNaN(parseInt(parts[2], 10))) {
      year = parseInt(parts[0], 10);
      day = parseInt(parts[2], 10);
    }

    const monthMap: Record<string, number> = {
      jan: 1, januari: 1, feb: 2, februari: 2, mar: 3, maret: 3,
      apr: 4, april: 4, mei: 5, may: 5, jun: 6, juni: 6,
      jul: 7, juli: 7, agu: 8, ags: 8, aug: 8, agustus: 8,
      sep: 9, september: 9, okt: 10, oct: 10, oktober: 10,
      nov: 11, november: 11, des: 12, dec: 12, desember: 12
    };

    let monthNum = monthMap[monthStr];
    if (!monthNum && !isNaN(parseInt(monthStr, 10))) {
      monthNum = parseInt(monthStr, 10);
    }

    if (!isNaN(day) && !isNaN(year) && monthNum && monthNum >= 1 && monthNum <= 12) {
      const yStr = year < 100 ? `20${year}` : `${year}`;
      const mStr = String(monthNum).padStart(2, '0');
      const dStr = String(day).padStart(2, '0');
      return `${yStr}-${mStr}-${dStr}`;
    }
  }

  const ms = Date.parse(trimmed);
  if (!isNaN(ms)) {
    const d = new Date(ms);
    const yStr = d.getFullYear();
    const mStr = String(d.getMonth() + 1).padStart(2, '0');
    const dStr = String(d.getDate()).padStart(2, '0');
    return `${yStr}-${mStr}-${dStr}`;
  }

  return '';
}

function fromIsoDateToFormatted(isoDate: string): string {
  if (!isoDate) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    const [year, month, day] = isoDate.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const mIdx = parseInt(month, 10) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      return `${parseInt(day, 10)} ${months[mIdx]} ${year}`;
    }
  }
  return isoDate;
}

const emptyFormData: Partial<Shipment> = {
  mjob: '',
  customer: '',
  cso: '',
  mode: 'FCL',
  pibAju: '',
  typeBc: '',
  mblMawb: '',
  hblHawb: '',
  liner: '',
  etd: '',
  eta: '',
  preAlert: '',
  paymentLiner: '',
  doReady: '',
  doExpired: '',
  paymentDepoWhs: '',
  depoContainerWarehouse: '',
  containerNo: '',
  c20: 0,
  c40: 0,
  cbm: '',
  kgs: '',
  portPlp: '',
  pibCreated: '',
  pibRespon: '',
  eirReady: '',
  planDelivery: '',
  deliveryDate: '',
  eorDate: '',
  condition: '',
  fillingEorMap: '',
  statusJob: '',
  statusAta: '',
  monthAta: '',
  yearAta: '',
  statusArrival: '',
  statusPaymentLiner: '',
  statusInvoiceDo: '',
  statusDo: '',
  agingDoProcessDays: 0,
  statusPaymentDepoWhs: '',
  statusInvoiceDepo: '',
  statusSppb: '',
  statusEir: '',
  statusDelivery: '',
  monthDelivery: '',
  statusInvoiceStorage: '',
  statusEor: '',
  agingEorDays: 0,
  statusShipment: 'IN PROGRESS',
  invoiceAgency: '',
  invoiceLiner: '',
  invoiceDepo: '',
  invoiceStorage: '',
  readyToBilling: '',
  agingReadyBillingDays: 0,
  submitPi: '',
  agingProcessSubmitPiDays: 0,
  statusInvoice: ''
};

export const ShipmentForm: React.FC<ShipmentFormProps> = ({
  initialData,
  onSave,
  onCancel
}) => {
  const [formData, setFormData] = useState<Partial<Shipment>>(emptyFormData);
  const [activeTab, setActiveTab] = useState<'general' | 'transport' | 'schedule' | 'status' | 'billing'>('general');

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    } else {
      // Clear all data for new shipment entry
      setFormData({
        ...emptyFormData
      });
    }
  }, [initialData]);

  const handleChange = (field: keyof Shipment, value: any) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };
      
      // Auto synchronize Status EOR when Status Delivery becomes DELIVERED
      if (field === 'statusDelivery' && (value === 'DELIVERED' || value.includes('DELIVERED'))) {
        if (!prev.statusEor || prev.statusEor === '') {
          updated.statusEor = 'WAITING EOR';
        }
      }

      return updated;
    });
  };

  const handleDateFieldChange = (field: keyof Shipment, isoValue: string) => {
    const formatted = fromIsoDateToFormatted(isoValue);
    setFormData(prev => {
      const updated = { ...prev, [field]: formatted };
      // Auto populate monthAta & yearAta if ETA is chosen and month/year are empty
      if (field === 'eta' && isoValue) {
        const [y, m] = isoValue.split('-');
        if (!prev.yearAta) updated.yearAta = y;
        if (!prev.monthAta) updated.monthAta = m;
      }
      return updated;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.mjob || !formData.customer) {
      alert('Mohon isi Nomor MJOB dan Nama Customer.');
      return;
    }

    const completeShipment: Shipment = {
      id: initialData?.id || (formData.mjob + '_' + Date.now()),
      mjob: formData.mjob || '',
      customer: formData.customer || '',
      cso: formData.cso || '',
      mode: (formData.mode as ShipmentMode) || 'FCL',
      pibAju: formData.pibAju || '',
      typeBc: formData.typeBc || '',
      mblMawb: formData.mblMawb || '',
      hblHawb: formData.hblHawb || '',
      liner: formData.liner || '',
      etd: formData.etd || '',
      eta: formData.eta || '',
      preAlert: formData.preAlert || '',
      paymentLiner: formData.paymentLiner || '',
      doReady: formData.doReady || '',
      doExpired: formData.doExpired || '',
      paymentDepoWhs: formData.paymentDepoWhs || '',
      depoContainerWarehouse: formData.depoContainerWarehouse || '',
      containerNo: formData.containerNo || '',
      c20: Number(formData.c20) || 0,
      c40: Number(formData.c40) || 0,
      cbm: formData.cbm || '0',
      kgs: formData.kgs || '0',
      portPlp: formData.portPlp || '',
      pibCreated: formData.pibCreated || '',
      pibRespon: formData.pibRespon || '',
      eirReady: formData.eirReady || '',
      planDelivery: formData.planDelivery || '',
      deliveryDate: formData.deliveryDate || '',
      eorDate: formData.eorDate || '',
      condition: formData.condition || '',
      fillingEorMap: formData.fillingEorMap || '',
      statusJob: formData.statusJob || 'MJOB CREATED',
      statusAta: formData.statusAta || '',
      monthAta: formData.monthAta || '',
      yearAta: formData.yearAta || '',
      statusArrival: formData.statusArrival || '',
      statusPaymentLiner: formData.statusPaymentLiner || '',
      statusInvoiceDo: formData.statusInvoiceDo || '',
      statusDo: formData.statusDo || '',
      agingDoProcessDays: formData.agingDoProcessDays ?? 0,
      statusPaymentDepoWhs: formData.statusPaymentDepoWhs || '',
      statusInvoiceDepo: formData.statusInvoiceDepo || '',
      statusSppb: formData.statusSppb || '',
      statusEir: formData.statusEir || '',
      statusDelivery: formData.statusDelivery || '',
      monthDelivery: formData.monthDelivery || '',
      statusInvoiceStorage: formData.statusInvoiceStorage || '',
      statusEor: formData.statusEor || '',
      agingEorDays: formData.agingEorDays ?? 0,
      statusShipment: formData.statusShipment || 'IN PROGRESS',
      invoiceAgency: formData.invoiceAgency || '',
      invoiceLiner: formData.invoiceLiner || '',
      invoiceDepo: formData.invoiceDepo || '',
      invoiceStorage: formData.invoiceStorage || '',
      readyToBilling: formData.readyToBilling || '',
      agingReadyBillingDays: formData.agingReadyBillingDays ?? 0,
      submitPi: formData.submitPi || '',
      agingProcessSubmitPiDays: formData.agingProcessSubmitPiDays ?? 0,
      statusInvoice: formData.statusInvoice || ''
    };

    onSave(completeShipment);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-600 rounded-xl">
              <Ship className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {initialData ? `Edit Job Order: ${initialData.mjob}` : 'Input Data Shipment Import Baru'}
              </h2>
              <p className="text-xs text-slate-400">
                Isi rincian data pengiriman, dokumen PIB, kontainer, dan status penagihan
              </p>
            </div>
          </div>
          <button 
            onClick={onCancel} 
            className="p-1.5 hover:bg-slate-800 rounded-lg transition text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="bg-slate-100 border-b border-slate-200 px-6 pt-2 flex space-x-1 overflow-x-auto text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`px-4 py-2.5 rounded-t-lg font-semibold transition flex items-center space-x-1.5 ${
              activeTab === 'general'
                ? 'bg-white text-blue-600 border-t-2 border-blue-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>1. Informasi Utama</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('transport')}
            className={`px-4 py-2.5 rounded-t-lg font-semibold transition flex items-center space-x-1.5 ${
              activeTab === 'transport'
                ? 'bg-white text-blue-600 border-t-2 border-blue-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Ship className="w-3.5 h-3.5" />
            <span>2. Transport & Kontainer</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('schedule')}
            className={`px-4 py-2.5 rounded-t-lg font-semibold transition flex items-center space-x-1.5 ${
              activeTab === 'schedule'
                ? 'bg-white text-blue-600 border-t-2 border-blue-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>3. Jadwal & Tanggal</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('status')}
            className={`px-4 py-2.5 rounded-t-lg font-semibold transition flex items-center space-x-1.5 ${
              activeTab === 'status'
                ? 'bg-white text-blue-600 border-t-2 border-blue-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>4. Status Operasional</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('billing')}
            className={`px-4 py-2.5 rounded-t-lg font-semibold transition flex items-center space-x-1.5 ${
              activeTab === 'billing'
                ? 'bg-white text-blue-600 border-t-2 border-blue-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>5. Billing & Invoice</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 flex-1 overflow-y-auto space-y-6 text-xs">
          {/* TAB 1: General Info */}
          {activeTab === 'general' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-700 mb-1">MJOB (Master Job No) *</label>
                <input
                  type="text"
                  required
                  value={formData.mjob || ''}
                  onChange={(e) => handleChange('mjob', e.target.value)}
                  placeholder="misal: NBISAC2608100080"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Nama Customer *</label>
                <input
                  type="text"
                  required
                  value={formData.customer || ''}
                  onChange={(e) => handleChange('customer', e.target.value)}
                  placeholder="misal: PT. HENKEL ADHESIVE TECHNOLOGIES"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">CSO (Customer Service Officer)</label>
                <select
                  value={formData.cso || ''}
                  onChange={(e) => handleChange('cso', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">-- Pilih CSO --</option>
                  <option value="ELSA">ELSA</option>
                  <option value="LINA">LINA</option>
                  <option value="AGENCY">AGENCY</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Mode Transportasi</label>
                <select
                  value={formData.mode || 'FCL'}
                  onChange={(e) => handleChange('mode', e.target.value as ShipmentMode)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
                >
                  <option value="FCL">FCL (Full Container Load)</option>
                  <option value="LCL">LCL (Less Container Load)</option>
                  <option value="AIR">AIR (Airfreight)</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Terima Pre-alert</label>
                <input
                  type="date"
                  value={toIsoDate(formData.preAlert)}
                  onChange={(e) => handleDateFieldChange('preAlert', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.preAlert && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.preAlert}</span>}
              </div>
            </div>
          )}

          {/* TAB 2: Transport & Container Details */}
          {activeTab === 'transport' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-700 mb-1">PIB AJU (No. Pendaftaran)</label>
                <input
                  type="text"
                  value={formData.pibAju || ''}
                  onChange={(e) => handleChange('pibAju', e.target.value)}
                  placeholder="misal: 01498"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Jenis BC (Dokumen Kepabeanan)</label>
                <select
                  value={formData.typeBc || ''}
                  onChange={(e) => handleChange('typeBc', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none"
                >
                  <option value="">-- Pilih Jenis BC --</option>
                  <option value="BC 2.0">BC 2.0 (Impor Untuk Dipakai)</option>
                  <option value="BC 2.3">BC 2.3 (Impor Ke TPB)</option>
                  <option value="BC 2.0 SSM">BC 2.0 SSM</option>
                  <option value="BC 1.6">BC 1.6</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Buat PIB</label>
                <input
                  type="date"
                  value={toIsoDate(formData.pibCreated)}
                  onChange={(e) => handleDateFieldChange('pibCreated', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.pibCreated && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.pibCreated}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Respon PIB / SPPB</label>
                <input
                  type="date"
                  value={toIsoDate(formData.pibRespon)}
                  onChange={(e) => handleDateFieldChange('pibRespon', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.pibRespon && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.pibRespon}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">MBL / MAWB (Master Bill of Lading)</label>
                <input
                  type="text"
                  value={formData.mblMawb || ''}
                  onChange={(e) => handleChange('mblMawb', e.target.value)}
                  placeholder="misal: ONEYANRF30406300"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-mono"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">HBL / HAWB</label>
                <input
                  type="text"
                  value={formData.hblHawb || ''}
                  onChange={(e) => handleChange('hblHawb', e.target.value)}
                  placeholder="misal: DIRECT atau HBL No"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Liner / Pelayaran / Maskapai</label>
                <input
                  type="text"
                  value={formData.liner || ''}
                  onChange={(e) => handleChange('liner', e.target.value)}
                  placeholder="misal: ONE LINE, EVERGREEN, MAERSK"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Port / Kode Terminal PLP</label>
                <input
                  type="text"
                  value={formData.portPlp || ''}
                  onChange={(e) => handleChange('portPlp', e.target.value)}
                  placeholder="misal: CTPS, CTTL, GPSU, JIMP"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Nomor Kontainer</label>
                <input
                  type="text"
                  value={formData.containerNo || ''}
                  onChange={(e) => handleChange('containerNo', e.target.value)}
                  placeholder="misal: TCLU7289260"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-mono"
                />
              </div>

              <div className="grid grid-cols-4 gap-2 md:col-span-2">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Jumlah 20ft</label>
                  <input
                    type="number"
                    value={formData.c20 ?? 0}
                    onChange={(e) => handleChange('c20', Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Jumlah 40ft</label>
                  <input
                    type="number"
                    value={formData.c40 ?? 0}
                    onChange={(e) => handleChange('c40', Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Volume (CBM)</label>
                  <input
                    type="text"
                    value={formData.cbm || ''}
                    onChange={(e) => handleChange('cbm', e.target.value)}
                    placeholder="misal: 12,500"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Berat (KGS)</label>
                  <input
                    type="text"
                    value={formData.kgs || ''}
                    onChange={(e) => handleChange('kgs', e.target.value)}
                    placeholder="misal: 1540,0"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Depo Kontainer / Gudang Warehouse</label>
                <input
                  type="text"
                  value={formData.depoContainerWarehouse || ''}
                  onChange={(e) => handleChange('depoContainerWarehouse', e.target.value)}
                  placeholder="misal: PT. CRANE INDO PERDANA"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                />
              </div>
            </div>
          )}

          {/* TAB 3: Schedule & Important Dates (WITH DATE PICKER) */}
          {activeTab === 'schedule' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-700 mb-1">ETD (Estimated Departure)</label>
                <input
                  type="date"
                  value={toIsoDate(formData.etd)}
                  onChange={(e) => handleDateFieldChange('etd', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.etd && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.etd}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">ETA (Estimated Arrival / ATA)</label>
                <input
                  type="date"
                  value={toIsoDate(formData.eta)}
                  onChange={(e) => handleDateFieldChange('eta', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.eta && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.eta}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Payment Liner</label>
                <input
                  type="date"
                  value={toIsoDate(formData.paymentLiner)}
                  onChange={(e) => handleDateFieldChange('paymentLiner', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.paymentLiner && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.paymentLiner}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">DO Ready</label>
                <input
                  type="date"
                  value={toIsoDate(formData.doReady)}
                  onChange={(e) => handleDateFieldChange('doReady', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.doReady && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.doReady}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">DO Expired</label>
                <input
                  type="date"
                  value={toIsoDate(formData.doExpired)}
                  onChange={(e) => handleDateFieldChange('doExpired', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.doExpired && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.doExpired}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Payment Depo / WHS</label>
                <input
                  type="date"
                  value={toIsoDate(formData.paymentDepoWhs)}
                  onChange={(e) => handleDateFieldChange('paymentDepoWhs', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.paymentDepoWhs && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.paymentDepoWhs}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">EIR Ready</label>
                <input
                  type="date"
                  value={toIsoDate(formData.eirReady)}
                  onChange={(e) => handleDateFieldChange('eirReady', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.eirReady && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.eirReady}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Plan Delivery</label>
                <input
                  type="date"
                  value={toIsoDate(formData.planDelivery)}
                  onChange={(e) => handleDateFieldChange('planDelivery', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.planDelivery && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.planDelivery}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Delivery Date (Realisasi)</label>
                <input
                  type="date"
                  value={toIsoDate(formData.deliveryDate)}
                  onChange={(e) => handleDateFieldChange('deliveryDate', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold"
                />
                {formData.deliveryDate && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.deliveryDate}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">EOR Date (Pengembalian Kontainer)</label>
                <input
                  type="date"
                  value={toIsoDate(formData.eorDate)}
                  onChange={(e) => handleDateFieldChange('eorDate', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.eorDate && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.eorDate}</span>}
              </div>
            </div>
          )}

          {/* TAB 4: Operational Status */}
          {activeTab === 'status' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Status Arrival</label>
                <select
                  value={formData.statusArrival || ''}
                  onChange={(e) => handleChange('statusArrival', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold"
                >
                  <option value="">-- Pilih Status Arrival --</option>
                  <option value="AT PORT">AT PORT (Tiba di Pelabuhan)</option>
                  <option value="ON VESSEL">ON VESSEL (Di Atas Kapal)</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Status Delivery</label>
                <select
                  value={formData.statusDelivery || ''}
                  onChange={(e) => handleChange('statusDelivery', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                >
                  <option value="">-- Pilih Status Delivery --</option>
                  <option value="WAITING DELIVERY">WAITING DELIVERY</option>
                  <option value="DELIVERED">DELIVERED (Selesai Kirim)</option>
                  <option value="WAITING PLAN DELIVERY">WAITING PLAN DELIVERY</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Status DO</label>
                <select
                  value={formData.statusDo || ''}
                  onChange={(e) => handleChange('statusDo', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                >
                  <option value="">-- Pilih Status DO --</option>
                  <option value="WAITING DO">WAITING DO</option>
                  <option value="DO READY">DO READY</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Aging DO Process (Hari)</label>
                <input
                  type="number"
                  value={formData.agingDoProcessDays ?? 0}
                  onChange={(e) => handleChange('agingDoProcessDays', Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Status SPPB (Bea Cukai)</label>
                <select
                  value={formData.statusSppb || ''}
                  onChange={(e) => handleChange('statusSppb', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                >
                  <option value="">-- Pilih Status SPPB --</option>
                  <option value="GET RESPON PIB">GET RESPON PIB (SPPB Terbit)</option>
                  <option value="WAITING RESPON PIB">WAITING RESPON PIB</option>
                  <option value="AGENCY ONLY">AGENCY ONLY</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Status EOR (Empty Return)</label>
                <select
                  value={formData.statusEor || ''}
                  onChange={(e) => handleChange('statusEor', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                >
                  <option value="">-- Pilih Status EOR --</option>
                  <option value="WAITING EOR">WAITING EOR</option>
                  <option value="EOR DONE">EOR DONE</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Aging EOR (Hari)</label>
                <input
                  type="number"
                  value={formData.agingEorDays ?? 0}
                  onChange={(e) => handleChange('agingEorDays', Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Kondisi Kontainer</label>
                <input
                  type="text"
                  value={formData.condition || ''}
                  onChange={(e) => handleChange('condition', e.target.value)}
                  placeholder="misal: AV (Available) / DM (Damage)"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Status Keseluruhan Shipment</label>
                <select
                  value={formData.statusShipment || 'IN PROGRESS'}
                  onChange={(e) => handleChange('statusShipment', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-bold"
                >
                  <option value="IN PROGRESS">IN PROGRESS (Sedang Berjalan)</option>
                  <option value="COMPLETE">COMPLETE (Selesai Keseluruhan)</option>
                  <option value="PENDING">PENDING</option>
                </select>
              </div>
            </div>
          )}

          {/* TAB 5: Billing & Invoice (WITH DATE PICKERS) */}
          {activeTab === 'billing' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Status Utama Invoice Tagihan</label>
                <select
                  value={formData.statusInvoice || ''}
                  onChange={(e) => handleChange('statusInvoice', e.target.value)}
                  className="w-full bg-slate-50 border border-blue-400 rounded-lg px-3 py-2 text-slate-900 font-bold text-sm"
                >
                  <option value="">-- Pilih Status Invoice --</option>
                  <option value="WAITING SUBMIT PI">WAITING SUBMIT PI</option>
                  <option value="READY SUBMIT TO BILLING">READY SUBMIT TO BILLING</option>
                  <option value="WAITING INVOICE LINER">WAITING INVOICE LINER</option>
                  <option value="WAITING INVOICE AGENCY">WAITING INVOICE AGENCY</option>
                  <option value="WAITING INVOICE STORAGE">WAITING INVOICE STORAGE</option>
                  <option value="COMPLETED">COMPLETED (Tagihan Selesai)</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Submit PI</label>
                <input
                  type="date"
                  value={toIsoDate(formData.submitPi)}
                  onChange={(e) => handleDateFieldChange('submitPi', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.submitPi && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.submitPi}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Aging Submit PI (Hari)</label>
                <input
                  type="number"
                  value={formData.agingProcessSubmitPiDays ?? 0}
                  onChange={(e) => handleChange('agingProcessSubmitPiDays', Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Ready To Billing</label>
                <input
                  type="date"
                  value={toIsoDate(formData.readyToBilling)}
                  onChange={(e) => handleDateFieldChange('readyToBilling', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.readyToBilling && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.readyToBilling}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Aging Ready Billing (Hari)</label>
                <input
                  type="number"
                  value={formData.agingReadyBillingDays ?? 0}
                  onChange={(e) => handleChange('agingReadyBillingDays', Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Invoice Liner</label>
                <input
                  type="date"
                  value={toIsoDate(formData.invoiceLiner)}
                  onChange={(e) => handleDateFieldChange('invoiceLiner', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.invoiceLiner && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.invoiceLiner}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Invoice Depo</label>
                <input
                  type="date"
                  value={toIsoDate(formData.invoiceDepo)}
                  onChange={(e) => handleDateFieldChange('invoiceDepo', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.invoiceDepo && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.invoiceDepo}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Invoice Storage</label>
                <input
                  type="date"
                  value={toIsoDate(formData.invoiceStorage)}
                  onChange={(e) => handleDateFieldChange('invoiceStorage', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.invoiceStorage && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.invoiceStorage}</span>}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Invoice Agency</label>
                <input
                  type="date"
                  value={toIsoDate(formData.invoiceAgency)}
                  onChange={(e) => handleDateFieldChange('invoiceAgency', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-medium"
                />
                {formData.invoiceAgency && <span className="text-[10px] text-blue-600 font-semibold mt-1 block">Tersimpan: {formData.invoiceAgency}</span>}
              </div>
            </div>
          )}

          {/* Form Footer Controls */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {activeTab !== 'general' && (
                <button
                  type="button"
                  onClick={() => {
                    if (activeTab === 'transport') setActiveTab('general');
                    if (activeTab === 'schedule') setActiveTab('transport');
                    if (activeTab === 'status') setActiveTab('schedule');
                    if (activeTab === 'billing') setActiveTab('status');
                  }}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium"
                >
                  Kembali
                </button>
              )}
              {activeTab !== 'billing' && (
                <button
                  type="button"
                  onClick={() => {
                    if (activeTab === 'general') setActiveTab('transport');
                    if (activeTab === 'transport') setActiveTab('schedule');
                    if (activeTab === 'schedule') setActiveTab('status');
                    if (activeTab === 'status') setActiveTab('billing');
                  }}
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-medium"
                >
                  Lanjut Tab Berikutnya &rarr;
                </button>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-medium transition"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold transition shadow-md shadow-emerald-700/20 flex items-center space-x-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Shipment</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
