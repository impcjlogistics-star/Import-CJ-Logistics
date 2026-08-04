export type ShipmentMode = 'FCL' | 'LCL' | 'AIR';

export interface Shipment {
  id: string; // Internal unique ID or MJOB
  mjob: string;
  customer: string;
  cso: string;
  mode: ShipmentMode;
  pibAju: string;
  typeBc: string;
  mblMawb: string;
  hblHawb: string;
  liner: string;
  etd: string;
  eta: string;
  preAlert?: string;
  paymentLiner: string;
  doReady: string;
  doExpired: string;
  paymentDepoWhs: string;
  depoContainerWarehouse: string;
  containerNo: string;
  c20: number;
  c40: number;
  cbm: string;
  kgs: string;
  portPlp: string;
  pibCreated: string;
  pibRespon: string;
  eirReady: string;
  planDelivery: string;
  deliveryDate: string;
  eorDate: string;
  condition: string;
  fillingEorMap: string;
  statusJob: string;
  statusAta: string;
  monthAta: string;
  yearAta: string;
  statusArrival: string;
  statusPaymentLiner: string;
  statusInvoiceDo: string;
  statusDo: string;
  agingDoProcessDays: number | string;
  statusPaymentDepoWhs: string;
  statusInvoiceDepo: string;
  statusSppb: string;
  statusEir: string;
  statusDelivery: string;
  monthDelivery: string;
  statusInvoiceStorage: string;
  statusEor: string;
  agingEorDays: number | string;
  statusShipment: string;
  invoiceAgency: string;
  invoiceLiner: string;
  invoiceDepo: string;
  invoiceStorage: string;
  readyToBilling: string;
  agingReadyBillingDays: number | string;
  submitPi: string;
  agingProcessSubmitPiDays: number | string;
  statusInvoice: string;
  memo?: string;
}

export type ViewMode = 'dashboard' | 'table' | 'form' | 'import-export';

export interface FilterState {
  search: string;
  customer: string;
  cso: string;
  mode: string;
  statusShipment: string;
  statusInvoice: string;
  statusArrival: string;
  statusDo: string;
  statusEor?: string;
  statusDelivery?: string;
  yearAta: string;
}
