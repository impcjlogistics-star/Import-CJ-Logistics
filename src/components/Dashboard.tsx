import React, { useMemo, useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend 
} from 'recharts';
import { 
  Ship, 
  Plane, 
  Box, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  TrendingUp, 
  Building2, 
  FileCheck, 
  ArrowRight,
  ShieldCheck,
  FileText,
  Layers,
  Calendar,
  ArrowUpDown,
  Truck,
  Hourglass,
  Award,
  Users,
  BarChart2
} from 'lucide-react';
import { Shipment, FilterState } from '../types';
import { parseDateStringToMs } from '../utils/dateUtils';
import { MonthlyReport } from './MonthlyReport';

interface DashboardProps {
  shipments: Shipment[];
  onSelectShipment: (shipment: Shipment) => void;
  onFilterByStatus: (statusFilter: Partial<FilterState>) => void;
  onNewShipmentClick: () => void;
}

const COLORS = ['#2563eb', '#059669', '#d97706', '#dc2626', '#8b5cf6', '#0284c7', '#e11d48'];

export const Dashboard: React.FC<DashboardProps> = ({
  shipments,
  onSelectShipment,
  onFilterByStatus,
  onNewShipmentClick,
}) => {
  // Metrics calculation
  const metrics = useMemo(() => {
    const total = shipments.length;
    let completed = 0;
    let waitingPi = 0;
    let readyBilling = 0;
    let atPort = 0;
    let onVessel = 0;
    let overdueEor = 0;
    let totalC20 = 0;
    let totalC40 = 0;
    let totalLclCbm = 0;
    let totalAirKgs = 0;
    let countLcl = 0;
    let countAir = 0;
    let countFcl = 0;
    let containersAtPort = 0;
    let containersOnVessel = 0;
    let containersCompleted = 0;
    let waitingDoCount = 0;
    let doReadyCount = 0;
    let totalAgingDoDays = 0;
    const pendingDoShipments: Shipment[] = [];
    const readyDoShipments: Shipment[] = [];

    const pendingDoAtPort: Shipment[] = [];
    const pendingDoOnVessel: Shipment[] = [];
    const pendingDoOtherArrival: Shipment[] = [];
    let totalAgingDoAtPortDays = 0;
    let totalAgingDoOnVesselDays = 0;

    let waitingEorCount = 0;
    let eorDoneCount = 0;
    let totalAgingEorDays = 0;
    const pendingEorShipments: Shipment[] = [];

    let waitingDeliveryCount = 0;
    let deliveredCount = 0;
    const pendingDeliveryShipments: Shipment[] = [];
    const deliveredShipments: Shipment[] = [];

    shipments.forEach(s => {
      const modeUpper = (s.mode || '').toUpperCase();
      const cbmVal = parseFloat(String(s.cbm || '0').replace(/\s/g, '').replace(',', '.')) || 0;
      const kgsVal = parseFloat(String(s.kgs || '0').replace(/\s/g, '').replace(',', '.')) || 0;

      if (modeUpper.includes('LCL') || cbmVal > 0) {
        totalLclCbm += cbmVal;
        countLcl++;
      }
      if (modeUpper.includes('AIR') || kgsVal > 0) {
        totalAirKgs += kgsVal;
        countAir++;
      }
      if (modeUpper.includes('FCL')) {
        countFcl++;
      }

      const invStatus = (s.statusInvoice || '').toUpperCase();
      const arrivalStatus = (s.statusArrival || '').toUpperCase();
      const doStatus = (s.statusDo || '').toUpperCase();
      const isDoReady = doStatus === 'DO READY';
      const doAging = typeof s.agingDoProcessDays === 'number' ? s.agingDoProcessDays : parseInt(String(s.agingDoProcessDays || '0'), 10) || 0;

      if (isDoReady) {
        doReadyCount++;
        readyDoShipments.push(s);
      } else {
        waitingDoCount++;
        totalAgingDoDays += Math.abs(doAging);
        pendingDoShipments.push(s);

        if (arrivalStatus.includes('AT PORT') || arrivalStatus.includes('PORT')) {
          pendingDoAtPort.push(s);
          totalAgingDoAtPortDays += Math.abs(doAging);
        } else if (arrivalStatus.includes('ON VESSEL') || arrivalStatus.includes('VESSEL')) {
          pendingDoOnVessel.push(s);
          totalAgingDoOnVesselDays += Math.abs(doAging);
        } else {
          pendingDoOtherArrival.push(s);
        }
      }

      // EOR tracking
      const eorStatus = (s.statusEor || '').toUpperCase();
      const eorDays = typeof s.agingEorDays === 'number' ? s.agingEorDays : parseInt(String(s.agingEorDays || '0'), 10) || 0;
      if (eorStatus.includes('WAITING') || eorStatus === 'WAITING EOR') {
        waitingEorCount++;
        totalAgingEorDays += Math.abs(eorDays);
        pendingEorShipments.push(s);
      } else if (eorStatus.includes('DONE')) {
        eorDoneCount++;
      }

      // Delivery tracking
      const deliveryStatus = (s.statusDelivery || '').toUpperCase();
      if (deliveryStatus.includes('WAITING') || deliveryStatus === 'WAITING DELIVERY' || deliveryStatus === 'WAITING PLAN DELIVERY') {
        waitingDeliveryCount++;
        pendingDeliveryShipments.push(s);
      } else if (deliveryStatus.includes('DELIVERED')) {
        deliveredCount++;
        deliveredShipments.push(s);
      }

      const c20Val = Number(s.c20) || 0;
      const c40Val = Number(s.c40) || 0;
      const containerSum = c20Val + c40Val;

      totalC20 += c20Val;
      totalC40 += c40Val;

      if (invStatus.includes('COMPLETED') || s.statusShipment === 'COMPLETE') {
        completed++;
        containersCompleted += containerSum;
      }
      if (invStatus.includes('WAITING SUBMIT PI')) waitingPi++;
      if (invStatus.includes('READY SUBMIT TO BILLING')) readyBilling++;
      if (arrivalStatus.includes('AT PORT')) {
        atPort++;
        containersAtPort += containerSum;
      }
      if (arrivalStatus.includes('ON VESSEL')) {
        onVessel++;
        containersOnVessel += containerSum;
      }
      if (eorDays > 10) overdueEor++;
    });

    const totalContainers = totalC20 + totalC40;
    const avgAgingDoDays = waitingDoCount > 0 ? (totalAgingDoDays / waitingDoCount).toFixed(1) : '0';
    const avgAgingDoAtPortDays = pendingDoAtPort.length > 0 ? (totalAgingDoAtPortDays / pendingDoAtPort.length).toFixed(1) : '0';
    const avgAgingDoOnVesselDays = pendingDoOnVessel.length > 0 ? (totalAgingDoOnVesselDays / pendingDoOnVessel.length).toFixed(1) : '0';
    const avgAgingEorDays = waitingEorCount > 0 ? (totalAgingEorDays / waitingEorCount).toFixed(1) : '0';

    return { 
      total, 
      completed, 
      waitingPi, 
      readyBilling, 
      atPort, 
      onVessel, 
      overdueEor,
      totalC20,
      totalC40,
      totalContainers,
      totalLclCbm,
      totalAirKgs,
      countLcl,
      countAir,
      countFcl,
      containersAtPort,
      containersOnVessel,
      containersCompleted,
      waitingDoCount,
      doReadyCount,
      avgAgingDoDays,
      pendingDoShipments,
      readyDoShipments,
      pendingDoAtPort,
      pendingDoOnVessel,
      pendingDoOtherArrival,
      pendingDoAtPortCount: pendingDoAtPort.length,
      pendingDoOnVesselCount: pendingDoOnVessel.length,
      pendingDoOtherArrivalCount: pendingDoOtherArrival.length,
      avgAgingDoAtPortDays,
      avgAgingDoOnVesselDays,
      waitingEorCount,
      eorDoneCount,
      avgAgingEorDays,
      pendingEorShipments,
      waitingDeliveryCount,
      deliveredCount,
      pendingDeliveryShipments,
      deliveredShipments
    };
  }, [shipments]);

  const [doSortOrder, setDoSortOrder] = useState<'asc' | 'desc'>('asc');
  const [selectedDoArrivalTab, setSelectedDoArrivalTab] = useState<'ALL' | 'AT PORT' | 'ON VESSEL' | 'OTHER'>('ALL');

  // Filter & Sort Pending DO Shipments by vessel ETA and selected arrival status tab
  const sortedPendingDoShipments = useMemo(() => {
    let list = metrics.pendingDoShipments;
    if (selectedDoArrivalTab === 'AT PORT') {
      list = metrics.pendingDoAtPort;
    } else if (selectedDoArrivalTab === 'ON VESSEL') {
      list = metrics.pendingDoOnVessel;
    } else if (selectedDoArrivalTab === 'OTHER') {
      list = metrics.pendingDoOtherArrival;
    }

    return [...list].sort((a, b) => {
      const msA = parseDateStringToMs(a.eta);
      const msB = parseDateStringToMs(b.eta);
      if (msA === msB) return 0;
      return doSortOrder === 'asc' ? msA - msB : msB - msA;
    });
  }, [metrics, selectedDoArrivalTab, doSortOrder]);

  // Mode Distribution Data
  const modeData = useMemo(() => {
    const counts = { FCL: 0, LCL: 0, AIR: 0 };
    shipments.forEach(s => {
      if (s.mode === 'AIR') counts.AIR++;
      else if (s.mode === 'LCL') counts.LCL++;
      else counts.FCL++;
    });
    return [
      { name: 'FCL (Full Container)', value: counts.FCL, color: '#2563eb' },
      { name: 'LCL (Less Container)', value: counts.LCL, color: '#059669' },
      { name: 'AIR (Airfreight)', value: counts.AIR, color: '#d97706' },
    ];
  }, [shipments]);

  // Top 5 Customers Data with complete metrics (Shipments, Containers, CBM, KGS)
  const customerData = useMemo(() => {
    const custMap: Record<string, {
      fullName: string;
      name: string;
      count: number;
      c20: number;
      c40: number;
      totalBox: number;
      totalTeus: number;
      totalCbm: number;
      totalKgs: number;
    }> = {};

    shipments.forEach(s => {
      const rawName = (s.customer && s.customer.trim() && s.customer !== '-') ? s.customer.trim() : 'Tanpa Customer';
      
      if (!custMap[rawName]) {
        const shortName = rawName.replace(/^PT\.\s*/i, '').substring(0, 18);
        custMap[rawName] = {
          fullName: rawName,
          name: shortName,
          count: 0,
          c20: 0,
          c40: 0,
          totalBox: 0,
          totalTeus: 0,
          totalCbm: 0,
          totalKgs: 0,
        };
      }

      const item = custMap[rawName];
      item.count++;

      const c20Val = Number(s.c20) || 0;
      const c40Val = Number(s.c40) || 0;
      item.c20 += c20Val;
      item.c40 += c40Val;
      item.totalBox += (c20Val + c40Val);
      item.totalTeus += (c20Val + (c40Val * 2));

      const cbmVal = parseFloat(String(s.cbm || '0').replace(/\s/g, '').replace(',', '.')) || 0;
      const kgsVal = parseFloat(String(s.kgs || '0').replace(/\s/g, '').replace(',', '.')) || 0;
      item.totalCbm += cbmVal;
      item.totalKgs += kgsVal;
    });

    return Object.values(custMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [shipments]);

  // Active metric tab for CSO Diagram
  const [activeCsoMetric, setActiveCsoMetric] = useState<'shipments' | 'containers' | 'cbm' | 'kgs'>('shipments');

  // CSO Performance & Cargo Load Data (Shipments, Containers, CBM, KGS)
  const csoDiagramData = useMemo(() => {
    const csoMap: Record<string, {
      csoName: string;
      displayName: string;
      shipments: number;
      c20: number;
      c40: number;
      totalBox: number;
      totalTeus: number;
      totalCbm: number;
      totalKgs: number;
    }> = {};

    shipments.forEach(s => {
      const rawCso = (s.cso && s.cso.trim() && s.cso !== '-') ? s.cso.trim().toUpperCase() : 'BELUM DITETAPKAN';
      
      if (!csoMap[rawCso]) {
        csoMap[rawCso] = {
          csoName: rawCso,
          displayName: rawCso.length > 18 ? rawCso.substring(0, 18) + '...' : rawCso,
          shipments: 0,
          c20: 0,
          c40: 0,
          totalBox: 0,
          totalTeus: 0,
          totalCbm: 0,
          totalKgs: 0,
        };
      }

      const item = csoMap[rawCso];
      item.shipments++;

      const c20Val = Number(s.c20) || 0;
      const c40Val = Number(s.c40) || 0;
      item.c20 += c20Val;
      item.c40 += c40Val;
      item.totalBox += (c20Val + c40Val);
      item.totalTeus += (c20Val + (c40Val * 2));

      const cbmVal = parseFloat(String(s.cbm || '0').replace(/\s/g, '').replace(',', '.')) || 0;
      const kgsVal = parseFloat(String(s.kgs || '0').replace(/\s/g, '').replace(',', '.')) || 0;
      item.totalCbm += cbmVal;
      item.totalKgs += kgsVal;
    });

    return Object.values(csoMap).sort((a, b) => b.shipments - a.shipments);
  }, [shipments]);

  // Invoice Status Pipeline
  const invoiceStatusData = useMemo(() => {
    const counts: Record<string, number> = {};
    shipments.forEach(s => {
      const st = s.statusInvoice || 'LAINNYA';
      counts[st] = (counts[st] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([status, value]) => ({ status, value }))
      .sort((a, b) => b.value - a.value);
  }, [shipments]);

  // High Priority / Action Needed Shipments
  const actionNeededShipments = useMemo(() => {
    return shipments
      .filter(s => {
        const inv = (s.statusInvoice || '').toUpperCase();
        const arrival = (s.statusArrival || '').toUpperCase();
        return inv.includes('WAITING SUBMIT PI') || inv.includes('READY SUBMIT TO BILLING') || arrival.includes('ON VESSEL');
      })
      .slice(0, 8);
  }, [shipments]);

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner Alert / Action Prompt */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 border border-blue-700/40 rounded-2xl p-5 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold">Ringkasan Status Operasional Import</h2>
          </div>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Total Cargo: <span className="font-semibold text-emerald-300">{metrics.totalContainers} Container</span> ({metrics.totalC20}x 20' & {metrics.totalC40}x 40'), <span className="font-semibold text-teal-300">{metrics.totalLclCbm.toLocaleString('id-ID', { maximumFractionDigits: 2 })} CBM</span> (LCL), dan <span className="font-semibold text-sky-300">{metrics.totalAirKgs.toLocaleString('id-ID', { maximumFractionDigits: 1 })} KGS</span> (Airfreight).
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={onNewShipmentClick}
            className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-4 py-2 rounded-xl transition shadow-lg shadow-blue-600/30 flex items-center space-x-1.5 cursor-pointer"
          >
            <span>+ Input Shipment Baru</span>
          </button>
        </div>
      </div>

      {/* Categorized KPI Cards Grid */}
      <div className="space-y-4">
        {/* Category 1: Cargo & Volume */}
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <span className="w-2 h-2 rounded-full bg-blue-600"></span>
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Volume & Muatan Cargo</h3>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Total Shipment Card */}
            <div 
              onClick={() => onFilterByStatus({})}
              className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-sm hover:shadow-md transition cursor-pointer hover:border-blue-400 group flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-medium text-slate-500 block">Total Job Import</span>
                <div className="text-2xl font-black text-slate-900 mt-0.5">{metrics.total} <span className="text-xs font-semibold text-slate-500">Job</span></div>
                <span className="text-[11px] text-slate-400 mt-1 block truncate">Semua data terdaftar</span>
              </div>
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition shadow-2xs">
                <Ship className="w-5 h-5" />
              </div>
            </div>

            {/* Total Container Card */}
            <div 
              onClick={() => onFilterByStatus({ mode: 'FCL' })}
              className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-sm hover:shadow-md transition cursor-pointer hover:border-indigo-400 group flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-medium text-slate-500 block">Total Container</span>
                <div className="text-2xl font-black text-indigo-950 mt-0.5">{metrics.totalContainers} <span className="text-xs font-semibold text-indigo-600">Box</span></div>
                <span className="text-[11px] text-indigo-700 font-semibold mt-1 block truncate">
                  20': {metrics.totalC20} | 40': {metrics.totalC40}
                </span>
              </div>
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition shadow-2xs">
                <Box className="w-5 h-5" />
              </div>
            </div>

            {/* Total CBM LCL Card */}
            <div 
              onClick={() => onFilterByStatus({ mode: 'LCL' })}
              className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-sm hover:shadow-md transition cursor-pointer hover:border-teal-400 group flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-medium text-slate-500 block">Total Volume (LCL)</span>
                <div className="text-2xl font-black text-teal-950 mt-0.5">
                  {metrics.totalLclCbm.toLocaleString('id-ID', { maximumFractionDigits: 2 })} <span className="text-xs font-semibold text-teal-600">m³</span>
                </div>
                <span className="text-[11px] text-teal-700 font-semibold mt-1 block truncate">
                  {metrics.countLcl} Job Order LCL
                </span>
              </div>
              <div className="p-3 bg-teal-50 text-teal-600 rounded-xl group-hover:bg-teal-600 group-hover:text-white transition shadow-2xs">
                <Layers className="w-5 h-5" />
              </div>
            </div>

            {/* Total KGS AIR Card */}
            <div 
              onClick={() => onFilterByStatus({ mode: 'AIR' })}
              className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-sm hover:shadow-md transition cursor-pointer hover:border-sky-400 group flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-medium text-slate-500 block">Total Berat (AIR)</span>
                <div className="text-2xl font-black text-sky-950 mt-0.5">
                  {metrics.totalAirKgs.toLocaleString('id-ID', { maximumFractionDigits: 1 })} <span className="text-xs font-semibold text-sky-600">Kg</span>
                </div>
                <span className="text-[11px] text-sky-700 font-semibold mt-1 block truncate">
                  {metrics.countAir} Job Airfreight
                </span>
              </div>
              <div className="p-3 bg-sky-50 text-sky-600 rounded-xl group-hover:bg-sky-600 group-hover:text-white transition shadow-2xs">
                <Plane className="w-5 h-5" />
              </div>
            </div>
          </div>
        </div>

        {/* Category 2: Operasional Status */}
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Status Operasional & Pengiriman</h3>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Waiting DO Card */}
            <div 
              onClick={() => onFilterByStatus({ statusDo: 'WAITING DO' })}
              className="bg-gradient-to-br from-amber-50/90 to-orange-50/40 p-4 rounded-xl border border-amber-300/80 shadow-sm hover:shadow-md transition cursor-pointer hover:border-amber-400 group flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-bold text-amber-900 block">Waiting DO</span>
                <div className="text-2xl font-black text-amber-950 mt-0.5">{metrics.waitingDoCount} <span className="text-xs font-bold text-amber-700">Job</span></div>
                <span className="text-[11px] text-amber-800 font-semibold mt-1 block truncate">
                  DO belum terbit
                </span>
              </div>
              <div className="p-3 bg-amber-500 text-white rounded-xl shadow-md shadow-amber-500/20 group-hover:bg-amber-600 transition">
                <FileText className="w-5 h-5" />
              </div>
            </div>

            {/* Waiting EOR Card */}
            <div 
              onClick={() => onFilterByStatus({ statusEor: 'WAITING EOR' })}
              className="bg-gradient-to-br from-rose-50/90 to-pink-50/40 p-4 rounded-xl border border-rose-300/80 shadow-sm hover:shadow-md transition cursor-pointer hover:border-rose-400 group flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-bold text-rose-900 block">Waiting EOR</span>
                <div className="text-2xl font-black text-rose-950 mt-0.5">{metrics.waitingEorCount} <span className="text-xs font-bold text-rose-700">Job</span></div>
                <span className="text-[11px] text-rose-800 font-semibold mt-1 block truncate">
                  Avg {metrics.avgAgingEorDays} Hari aging
                </span>
              </div>
              <div className="p-3 bg-rose-500 text-white rounded-xl shadow-md shadow-rose-500/20 group-hover:bg-rose-600 transition">
                <Hourglass className="w-5 h-5" />
              </div>
            </div>

            {/* Status Delivery Card */}
            <div 
              onClick={() => onFilterByStatus({ statusDelivery: 'WAITING DELIVERY' })}
              className="bg-gradient-to-br from-emerald-50/90 to-teal-50/40 p-4 rounded-xl border border-emerald-300/80 shadow-sm hover:shadow-md transition cursor-pointer hover:border-emerald-400 group flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-bold text-emerald-900 block">Waiting Delivery</span>
                <div className="text-2xl font-black text-emerald-950 mt-0.5">{metrics.waitingDeliveryCount} <span className="text-xs font-bold text-emerald-700">Job</span></div>
                <span className="text-[11px] text-emerald-800 font-semibold mt-1 block truncate">
                  {metrics.deliveredCount} Delivered
                </span>
              </div>
              <div className="p-3 bg-emerald-600 text-white rounded-xl shadow-md shadow-emerald-600/20 group-hover:bg-emerald-700 transition">
                <Truck className="w-5 h-5" />
              </div>
            </div>

            {/* Complete Card */}
            <div 
              onClick={() => onFilterByStatus({ statusShipment: 'COMPLETE' })}
              className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-sm hover:shadow-md transition cursor-pointer hover:border-emerald-400 group flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-medium text-slate-500 block">Shipment Complete</span>
                <div className="text-2xl font-black text-emerald-600 mt-0.5">{metrics.completed} <span className="text-xs font-bold text-emerald-700">Job</span></div>
                <span className="text-[11px] text-emerald-700 font-medium mt-1 block truncate">
                  {((metrics.completed / (metrics.total || 1)) * 100).toFixed(0)}% Selesai
                </span>
              </div>
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition shadow-2xs">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
          </div>
        </div>

        {/* Category 3: Billing & Vessel Arrival */}
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <span className="w-2 h-2 rounded-full bg-purple-600"></span>
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Status Tagihan & Posisi Kapal</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Ready To Billing Card */}
            <div 
              onClick={() => onFilterByStatus({ statusInvoice: 'READY SUBMIT TO BILLING' })}
              className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-sm hover:shadow-md transition cursor-pointer hover:border-purple-400 group flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-medium text-slate-500 block">Ready To Billing</span>
                <div className="text-2xl font-black text-purple-600 mt-0.5">{metrics.readyBilling} <span className="text-xs font-bold text-purple-700">Job</span></div>
                <span className="text-[11px] text-purple-600 font-semibold mt-1 block truncate">Siap ditagihkan</span>
              </div>
              <div className="p-3 bg-purple-50 text-purple-600 rounded-xl group-hover:bg-purple-600 group-hover:text-white transition shadow-2xs">
                <FileCheck className="w-5 h-5" />
              </div>
            </div>

            {/* At Port Card */}
            <div 
              onClick={() => onFilterByStatus({ statusArrival: 'AT PORT' })}
              className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-sm hover:shadow-md transition cursor-pointer hover:border-cyan-400 group flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-medium text-slate-500 block">Status AT PORT</span>
                <div className="text-2xl font-black text-cyan-600 mt-0.5">{metrics.atPort} <span className="text-xs font-bold text-cyan-700">Job</span></div>
                <span className="text-[11px] text-cyan-700 font-semibold mt-1 block truncate">Tiba di pelabuhan</span>
              </div>
              <div className="p-3 bg-cyan-50 text-cyan-600 rounded-xl group-hover:bg-cyan-600 group-hover:text-white transition shadow-2xs">
                <Building2 className="w-5 h-5" />
              </div>
            </div>

            {/* On Vessel Card */}
            <div 
              onClick={() => onFilterByStatus({ statusArrival: 'ON VESSEL' })}
              className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-sm hover:shadow-md transition cursor-pointer hover:border-indigo-400 group flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-medium text-slate-500 block">Status ON VESSEL</span>
                <div className="text-2xl font-black text-indigo-600 mt-0.5">{metrics.onVessel} <span className="text-xs font-bold text-indigo-700">Job</span></div>
                <span className="text-[11px] text-indigo-700 font-semibold mt-1 block truncate">Dalam pelayaran</span>
              </div>
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition shadow-2xs">
                <Plane className="w-5 h-5" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Rincian Ringkasan Container & Volume Analysis */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg">
              <Box className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Rincian & Rekapitulasi Muatan Import (FCL, LCL, AIR)</h3>
              <p className="text-xs text-slate-500">Statistik volume container, kubikasi LCL (CBM), serta berat airfreight (KGS)</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="bg-indigo-50 text-indigo-700 text-xs font-semibold px-2.5 py-1 rounded-md border border-indigo-200">
              {metrics.totalContainers} Container
            </span>
            <span className="bg-teal-50 text-teal-700 text-xs font-semibold px-2.5 py-1 rounded-md border border-teal-200">
              {metrics.totalLclCbm.toLocaleString('id-ID', { maximumFractionDigits: 2 })} CBM
            </span>
            <span className="bg-sky-50 text-sky-700 text-xs font-semibold px-2.5 py-1 rounded-md border border-sky-200">
              {metrics.totalAirKgs.toLocaleString('id-ID', { maximumFractionDigits: 1 })} KGS
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Container Size Breakdown (FCL) */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Box className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Container FCL (20' & 40')</span>
                </span>
                <span className="text-[10px] font-bold text-indigo-600">{metrics.totalContainers} Box</span>
              </div>
              <div className="grid grid-cols-2 gap-2 my-2">
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-center">
                  <span className="text-[10px] font-medium text-slate-500 block">Ukuran 20 Ft</span>
                  <span className="text-lg font-bold text-blue-700">{metrics.totalC20} <span className="text-xs text-slate-400">Box</span></span>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-center">
                  <span className="text-[10px] font-medium text-slate-500 block">Ukuran 40 Ft</span>
                  <span className="text-lg font-bold text-indigo-700">{metrics.totalC40} <span className="text-xs text-slate-400">Box</span></span>
                </div>
              </div>
            </div>

            {/* Visual ratio progress bar */}
            <div className="mt-2">
              <div className="flex justify-between text-[10px] font-semibold text-slate-600 mb-1">
                <span>20' ({((metrics.totalC20 / (metrics.totalContainers || 1)) * 100).toFixed(0)}%)</span>
                <span>40' ({((metrics.totalC40 / (metrics.totalContainers || 1)) * 100).toFixed(0)}%)</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden flex">
                <div 
                  className="bg-blue-600 h-2 transition-all duration-500" 
                  style={{ width: `${(metrics.totalC20 / (metrics.totalContainers || 1)) * 100}%` }}
                />
                <div 
                  className="bg-indigo-600 h-2 transition-all duration-500" 
                  style={{ width: `${(metrics.totalC40 / (metrics.totalContainers || 1)) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Card 2: LCL Volume Breakdown */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-teal-600" />
                  <span>Volume Shipment LCL</span>
                </span>
                <span className="text-[10px] font-bold text-teal-700">{metrics.countLcl} Job Order</span>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-slate-200 my-2">
                <span className="text-[10px] font-medium text-slate-500 block">Total Volume Kubikasi (CBM)</span>
                <div className="text-xl font-black text-teal-800 flex items-baseline gap-1">
                  <span>{metrics.totalLclCbm.toLocaleString('id-ID', { maximumFractionDigits: 3 })}</span>
                  <span className="text-xs font-bold text-teal-600">m³</span>
                </div>
              </div>
            </div>
            <div className="p-2 rounded-lg bg-white border border-slate-200 text-xs flex justify-between items-center">
              <span className="text-slate-500 text-[11px]">Rata-rata CBM / Job</span>
              <span className="font-bold text-teal-700">
                {(metrics.totalLclCbm / (metrics.countLcl || 1)).toFixed(2)} m³
              </span>
            </div>
          </div>

          {/* Card 3: Airfreight Weight Breakdown */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Plane className="w-3.5 h-3.5 text-sky-600" />
                  <span>Berat Airfreight (AIR)</span>
                </span>
                <span className="text-[10px] font-bold text-sky-700">{metrics.countAir} Job Order</span>
              </div>
              <div className="p-2.5 rounded-lg bg-white border border-slate-200 my-2">
                <span className="text-[10px] font-medium text-slate-500 block">Total Berat Gross (KGS)</span>
                <div className="text-xl font-black text-sky-800 flex items-baseline gap-1">
                  <span>{metrics.totalAirKgs.toLocaleString('id-ID', { maximumFractionDigits: 1 })}</span>
                  <span className="text-xs font-bold text-sky-600">Kg</span>
                </div>
              </div>
            </div>
            <div className="p-2 rounded-lg bg-white border border-slate-200 text-xs flex justify-between items-center">
              <span className="text-slate-500 text-[11px]">Rata-rata Berat / Job</span>
              <span className="font-bold text-sky-700">
                {(metrics.totalAirKgs / (metrics.countAir || 1)).toFixed(1)} Kg
              </span>
            </div>
          </div>

          {/* Card 4: Posisi Cargo & Status */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
            <span className="text-xs font-semibold text-slate-700 mb-2 block">Status Posisi & Pergerakan Barang</span>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 text-xs">
                <span className="flex items-center space-x-1.5 text-slate-600 font-medium">
                  <span className="w-2 h-2 rounded-full bg-cyan-500" />
                  <span>At Port (Pelabuhan)</span>
                </span>
                <span className="font-bold text-slate-900">{metrics.atPort} Job ({metrics.containersAtPort} Box)</span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 text-xs">
                <span className="flex items-center space-x-1.5 text-slate-600 font-medium">
                  <span className="w-2 h-2 rounded-full bg-indigo-500" />
                  <span>On Vessel (Kapal)</span>
                </span>
                <span className="font-bold text-slate-900">{metrics.onVessel} Job ({metrics.containersOnVessel} Box)</span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 text-xs">
                <span className="flex items-center space-x-1.5 text-slate-600 font-medium">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Delivered / Complete</span>
                </span>
                <span className="font-bold text-slate-900">{metrics.completed} Job</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Top 5 Customer Import Terbanyak Section */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              <span>Top 5 Customer dengan Import Terbanyak</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Peringkat 5 customer teratas berdasarkan jumlah shipment (MJOB), total container (Box/TEU), volume LCL (CBM), dan berat airfreight (KGS)
            </p>
          </div>
          <span className="bg-amber-50 text-amber-700 text-xs font-bold px-2.5 py-1 rounded-lg border border-amber-200 flex items-center gap-1">
            <Award className="w-3.5 h-3.5" />
            <span>Top 5 Ranking</span>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Chart (Left 5 Cols) */}
          <div className="lg:col-span-5 bg-slate-50/70 p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-bold text-slate-700">Grafik Frekuensi Import (MJOB)</span>
              <span className="text-[10px] text-slate-400 font-mono">Top 5 Customer</span>
            </div>
            <div className="h-56 w-full my-auto">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={customerData} layout="vertical" margin={{ top: 5, right: 15, left: 10, bottom: 5 }}>
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 10, fill: '#334155' }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                    formatter={(value: number) => [`${value} Shipment`, 'Jumlah MJOB']}
                  />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                    {customerData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="text-[11px] text-slate-500 text-center pt-2 border-t border-slate-200/60">
              Total {customerData.reduce((acc, curr) => acc + curr.count, 0)} shipment dikelola oleh Top 5 Customer
            </div>
          </div>

          {/* Detailed Table (Right 7 Cols) */}
          <div className="lg:col-span-7 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 text-slate-200 font-semibold border-b border-slate-800">
                  <th className="py-2.5 px-3 text-center w-12">RANK</th>
                  <th className="py-2.5 px-3">NAMA CUSTOMER</th>
                  <th className="py-2.5 px-3 text-center">SHIPMENT (MJOB)</th>
                  <th className="py-2.5 px-3 text-center">CONTAINER (20'/40')</th>
                  <th className="py-2.5 px-3 text-center">LCL (CBM)</th>
                  <th className="py-2.5 px-3 text-center">AIR (KGS)</th>
                  <th className="py-2.5 px-3 text-right">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customerData.map((cust, idx) => {
                  const rankBadges = [
                    'bg-amber-100 text-amber-900 border-amber-300 font-black',
                    'bg-slate-200 text-slate-800 border-slate-300 font-black',
                    'bg-amber-700/10 text-amber-900 border-amber-600/30 font-black',
                    'bg-blue-50 text-blue-800 border-blue-200 font-bold',
                    'bg-indigo-50 text-indigo-800 border-indigo-200 font-bold',
                  ];

                  return (
                    <tr key={cust.fullName} className="hover:bg-amber-50/30 transition">
                      <td className="py-2.5 px-3 text-center">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs border ${rankBadges[idx] || 'bg-slate-100 text-slate-700'}`}>
                          #{idx + 1}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 font-bold text-slate-900 max-w-[160px] truncate" title={cust.fullName}>
                        <div className="flex items-center space-x-1.5">
                          <Building2 className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                          <span className="truncate">{cust.fullName}</span>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-center font-extrabold text-blue-700">
                        {cust.count} Job
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <div className="font-bold text-emerald-800">
                          {cust.totalBox} Box <span className="text-[10px] text-emerald-600">({cust.totalTeus} TEU)</span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-normal">
                          20': {cust.c20} | 40': {cust.c40}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-center font-semibold text-teal-800">
                        {cust.totalCbm > 0 ? (
                          <span className="px-1.5 py-0.5 bg-teal-50 text-teal-800 rounded font-bold border border-teal-200 text-[11px]">
                            {cust.totalCbm.toFixed(2)} m³
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">-</span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-center font-semibold text-sky-800">
                        {cust.totalKgs > 0 ? (
                          <span className="px-1.5 py-0.5 bg-sky-50 text-sky-800 rounded font-bold border border-sky-200 text-[11px]">
                            {cust.totalKgs.toFixed(1)} Kg
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">-</span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => onFilterByStatus({ customer: cust.fullName })}
                          className="px-2 py-1 bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-800 rounded text-[11px] font-bold transition cursor-pointer"
                          title="Filter shipment customer ini"
                        >
                          Filter
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Diagram Performansi & Beban Kerja per CSO */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" />
              <span>Diagram & Rekapitulasi Beban Kerja Setiap CSO</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Grafik dan analisis perbandingan total shipment, container, volume LCL, dan berat airfreight per Customer Service Officer
            </p>
          </div>

          {/* Metric Selector Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl border border-slate-200/60 text-xs font-semibold">
            <button
              onClick={() => setActiveCsoMetric('shipments')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${
                activeCsoMetric === 'shipments'
                  ? 'bg-blue-600 text-white shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>Shipment (MJOB)</span>
            </button>

            <button
              onClick={() => setActiveCsoMetric('containers')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${
                activeCsoMetric === 'containers'
                  ? 'bg-emerald-600 text-white shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>Container (Box)</span>
            </button>

            <button
              onClick={() => setActiveCsoMetric('cbm')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${
                activeCsoMetric === 'cbm'
                  ? 'bg-teal-600 text-white shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>LCL (CBM)</span>
            </button>

            <button
              onClick={() => setActiveCsoMetric('kgs')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${
                activeCsoMetric === 'kgs'
                  ? 'bg-sky-600 text-white shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Plane className="w-3.5 h-3.5" />
              <span>Air (KGS)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Visual Diagram Chart (Left 5 Cols) */}
          <div className="lg:col-span-5 bg-slate-50/70 p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-bold text-slate-700">
                {activeCsoMetric === 'shipments' && 'Grafik Total Shipment per CSO (Job)'}
                {activeCsoMetric === 'containers' && 'Grafik Total Container per CSO (Box)'}
                {activeCsoMetric === 'cbm' && 'Grafik Volume LCL per CSO (CBM)'}
                {activeCsoMetric === 'kgs' && 'Grafik Berat Airfreight per CSO (KGS)'}
              </span>
              <span className="text-[10px] text-slate-400 font-mono">CSO Overview</span>
            </div>

            <div className="h-64 w-full my-auto">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={csoDiagramData} layout="vertical" margin={{ top: 5, right: 15, left: 10, bottom: 5 }}>
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis dataKey="displayName" type="category" width={110} tick={{ fontSize: 10, fill: '#334155' }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                    formatter={(val: number) => {
                      if (activeCsoMetric === 'shipments') return [`${val} Job Order`, 'Total Shipment'];
                      if (activeCsoMetric === 'containers') return [`${val} Box Container`, 'Total Container'];
                      if (activeCsoMetric === 'cbm') return [`${val.toFixed(2)} m³`, 'Volume LCL (CBM)'];
                      return [`${val.toFixed(1)} Kg`, 'Berat Airfreight (KGS)'];
                    }}
                  />
                  <Bar 
                    dataKey={
                      activeCsoMetric === 'shipments' ? 'shipments' :
                      activeCsoMetric === 'containers' ? 'totalBox' :
                      activeCsoMetric === 'cbm' ? 'totalCbm' : 'totalKgs'
                    } 
                    radius={[0, 6, 6, 0]}
                  >
                    {csoDiagramData.map((_, index) => {
                      const barColors = {
                        shipments: ['#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#c084fc', '#e879f9'],
                        containers: ['#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0'],
                        cbm: ['#0d9488', '#14b8a6', '#2dd4bf', '#5eead4', '#99f6e4'],
                        kgs: ['#0284c7', '#38bdf8', '#7dd3fc', '#bae6fd', '#e0f2fe'],
                      };
                      const palette = barColors[activeCsoMetric] || COLORS;
                      return <Cell key={`cso-bar-${index}`} fill={palette[index % palette.length]} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="text-[11px] text-slate-500 text-center pt-2 border-t border-slate-200/60 flex items-center justify-around">
              <span>Total CSO: <strong className="text-slate-800">{csoDiagramData.length} User</strong></span>
              <span>Total MJOB: <strong className="text-blue-700">{csoDiagramData.reduce((acc, c) => acc + c.shipments, 0)} Job</strong></span>
            </div>
          </div>

          {/* Full Table Breakdown per CSO (Right 7 Cols) */}
          <div className="lg:col-span-7 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 text-slate-200 font-semibold border-b border-slate-800">
                  <th className="py-2.5 px-3">CSO NAME</th>
                  <th className="py-2.5 px-3 text-center">SHIPMENT (MJOB)</th>
                  <th className="py-2.5 px-3 text-center">CONTAINER (20'/40')</th>
                  <th className="py-2.5 px-3 text-center">LCL (CBM)</th>
                  <th className="py-2.5 px-3 text-center">AIR (KGS)</th>
                  <th className="py-2.5 px-3 text-right">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {csoDiagramData.map((cso) => (
                  <tr key={cso.csoName} className="hover:bg-indigo-50/30 transition">
                    <td className="py-2.5 px-3 font-bold text-slate-900">
                      <div className="flex items-center space-x-1.5">
                        <Users className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
                        <span className="truncate">{cso.csoName}</span>
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-center font-extrabold text-blue-700">
                      {cso.shipments} Job
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <div className="font-bold text-emerald-800">
                        {cso.totalBox} Box <span className="text-[10px] text-emerald-600">({cso.totalTeus} TEU)</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-normal">
                        20': {cso.c20} | 40': {cso.c40}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-center font-semibold text-teal-800">
                      {cso.totalCbm > 0 ? (
                        <span className="px-1.5 py-0.5 bg-teal-50 text-teal-800 rounded font-bold border border-teal-200 text-[11px]">
                          {cso.totalCbm.toFixed(2)} m³
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">-</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-center font-semibold text-sky-800">
                      {cso.totalKgs > 0 ? (
                        <span className="px-1.5 py-0.5 bg-sky-50 text-sky-800 rounded font-bold border border-sky-200 text-[11px]">
                          {cso.totalKgs.toFixed(1)} Kg
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">-</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => onFilterByStatus({ cso: cso.csoName })}
                        className="px-2 py-1 bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-800 rounded text-[11px] font-bold transition cursor-pointer"
                        title={`Filter shipment CSO ${cso.csoName}`}
                      >
                        Filter
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Mode Distribution & Invoice Pipeline Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Mode Distribution Pie */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Box className="w-4 h-4 text-emerald-600" />
                <span>Distribusi Mode Transportasi</span>
              </h3>
              <span className="text-xs text-slate-400">FCL / LCL / AIR</span>
            </div>
            <p className="text-xs text-slate-500 mb-2">Proporsi jenis pengiriman yang dikelola</p>
          </div>

          <div className="h-52 w-full my-auto">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={modeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {modeData.map((entry, index) => (
                    <Cell key={`pie-cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center">
            {modeData.map((m) => (
              <div key={m.name} className="p-2 rounded-lg bg-slate-50">
                <span className="text-[10px] text-slate-500 font-medium block">{m.name.split(' ')[0]}</span>
                <span className="text-sm font-bold text-slate-800">{m.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Invoice Status Distribution Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-purple-600" />
              <span>Status Penagihan & Billing Invoice Pipeline</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Distribusi status dokumen tagihan dari seluruh job order</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {invoiceStatusData.map((item, idx) => (
            <div 
              key={item.status}
              onClick={() => onFilterByStatus({ statusInvoice: item.status })}
              className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition cursor-pointer flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold text-slate-600 truncate mr-2" title={item.status}>
                  {item.status}
                </span>
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
              </div>
              <div className="flex items-baseline justify-between mt-2">
                <span className="text-xl font-extrabold text-slate-900">{item.value}</span>
                <span className="text-[10px] text-slate-400">
                  {((item.value / shipments.length) * 100).toFixed(0)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Monthly & CSO Workload Report Section */}
      <MonthlyReport 
        shipments={shipments} 
        onFilterByStatus={onFilterByStatus} 
        onSelectShipment={onSelectShipment} 
      />

      {/* Status DO Monitoring Section */}
      <div className="bg-white rounded-2xl border border-amber-200/90 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-amber-50/60 via-orange-50/30 to-white flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="p-2.5 bg-amber-500 text-white rounded-xl shadow-md shadow-amber-500/20 mt-0.5">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <h3 className="text-base font-bold text-slate-900">Status Delivery Order (DO) Monitoring</h3>
                <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-amber-200">
                  {metrics.waitingDoCount} Pending DO
                </span>
                <span className="bg-amber-50 text-amber-900 text-[10px] font-semibold px-2 py-0.5 rounded border border-amber-200/80 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-amber-600" />
                  <span>Urutan: ETA Kapal ({doSortOrder === 'asc' ? 'Terlama → Terbaru' : 'Terbaru → Terlama'})</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Pemantauan dokumen Delivery Order (DO) berdasarkan status kedatangan kapal (AT PORT vs ON VESSEL).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setDoSortOrder(doSortOrder === 'asc' ? 'desc' : 'asc')}
              className="text-xs bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold px-3 py-1.5 rounded-lg border border-amber-300 transition flex items-center space-x-1 cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-amber-700" />
              <span>Urutkan ETA: {doSortOrder === 'asc' ? 'Awal → Akhir' : 'Akhir → Awal'}</span>
            </button>
            <button
              onClick={() => onFilterByStatus({ statusDo: 'WAITING DO', statusArrival: selectedDoArrivalTab === 'ALL' ? '' : selectedDoArrivalTab })}
              className="text-xs bg-amber-600 hover:bg-amber-700 text-white font-semibold px-3 py-1.5 rounded-lg transition shadow-sm flex items-center space-x-1 cursor-pointer"
            >
              <span>Buka Tabel DO Pending ({metrics.waitingDoCount})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Arrival Status Filter Tabs */}
        <div className="bg-slate-900 p-2.5 px-5 flex flex-wrap items-center gap-2 border-b border-slate-800">
          <span className="text-slate-400 text-xs font-semibold mr-1 flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Filter Status Arrival:</span>
          </span>

          <button
            onClick={() => setSelectedDoArrivalTab('ALL')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
              selectedDoArrivalTab === 'ALL'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <span>Semua Pending DO</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
              selectedDoArrivalTab === 'ALL' ? 'bg-slate-950 text-amber-400' : 'bg-slate-700 text-slate-300'
            }`}>
              {metrics.waitingDoCount}
            </span>
          </button>

          <button
            onClick={() => setSelectedDoArrivalTab('AT PORT')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
              selectedDoArrivalTab === 'AT PORT'
                ? 'bg-rose-600 text-white shadow-sm ring-2 ring-rose-400/50'
                : 'bg-slate-800 text-rose-300 hover:bg-slate-700 hover:text-rose-200'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse"></span>
            <span>AT PORT (Sudah Tiba)</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
              selectedDoArrivalTab === 'AT PORT' ? 'bg-rose-950 text-rose-200' : 'bg-rose-950/60 text-rose-300'
            }`}>
              {metrics.pendingDoAtPortCount}
            </span>
          </button>

          <button
            onClick={() => setSelectedDoArrivalTab('ON VESSEL')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
              selectedDoArrivalTab === 'ON VESSEL'
                ? 'bg-blue-600 text-white shadow-sm ring-2 ring-blue-400/50'
                : 'bg-slate-800 text-blue-300 hover:bg-slate-700 hover:text-blue-200'
            }`}
          >
            <Ship className="w-3.5 h-3.5" />
            <span>ON VESSEL (Di Laut)</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
              selectedDoArrivalTab === 'ON VESSEL' ? 'bg-blue-950 text-blue-200' : 'bg-blue-950/60 text-blue-300'
            }`}>
              {metrics.pendingDoOnVesselCount}
            </span>
          </button>

          {metrics.pendingDoOtherArrivalCount > 0 && (
            <button
              onClick={() => setSelectedDoArrivalTab('OTHER')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                selectedDoArrivalTab === 'OTHER'
                  ? 'bg-slate-600 text-white shadow-sm'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <span>Lainnya</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-700 text-slate-300">
                {metrics.pendingDoOtherArrivalCount}
              </span>
            </button>
          )}
        </div>

        {/* Mini DO Summary Stats Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 bg-slate-50/60 border-b border-slate-100 text-xs">
          <div className="p-3 px-4 flex items-center justify-between bg-rose-50/30">
            <div>
              <span className="text-slate-500 font-medium block text-[11px]">AT PORT (Pending DO):</span>
              <span className="text-[10px] text-rose-700 font-semibold">Rata-rata Aging: {metrics.avgAgingDoAtPortDays} Hari</span>
            </div>
            <span className="font-extrabold text-rose-700 text-base">{metrics.pendingDoAtPortCount} Job</span>
          </div>

          <div className="p-3 px-4 flex items-center justify-between bg-blue-50/30">
            <div>
              <span className="text-slate-500 font-medium block text-[11px]">ON VESSEL (Pending DO):</span>
              <span className="text-[10px] text-blue-700 font-semibold">Rata-rata Aging: {metrics.avgAgingDoOnVesselDays} Hari</span>
            </div>
            <span className="font-extrabold text-blue-700 text-base">{metrics.pendingDoOnVesselCount} Job</span>
          </div>

          <div className="p-3 px-4 flex items-center justify-between">
            <div>
              <span className="text-slate-500 font-medium block text-[11px]">Total Pending DO:</span>
              <span className="text-[10px] text-amber-700 font-semibold">Rata-rata Aging: {metrics.avgAgingDoDays} Hari</span>
            </div>
            <span className="font-extrabold text-amber-600 text-base">{metrics.waitingDoCount} Job</span>
          </div>

          <div className="p-3 px-4 flex items-center justify-between">
            <div>
              <span className="text-slate-500 font-medium block text-[11px]">Total DO Ready:</span>
              <span className="text-[10px] text-emerald-700 font-semibold">Selesai Terbit</span>
            </div>
            <span className="font-extrabold text-emerald-600 text-base">{metrics.doReadyCount} Job</span>
          </div>
        </div>

        {/* DO Pending Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-slate-300 font-semibold border-b border-slate-800">
                <th className="py-3 px-4">MJOB / PIB AJU</th>
                <th className="py-3 px-4">CUSTOMER & CSO</th>
                <th className="py-3 px-4">LINER & MODE</th>
                <th className="py-3 px-4">STATUS ARRIVAL</th>
                <th 
                  onClick={() => setDoSortOrder(doSortOrder === 'asc' ? 'desc' : 'asc')}
                  className="py-3 px-4 cursor-pointer hover:bg-slate-800 transition select-none text-amber-300 font-bold"
                  title="Klik untuk mengubah urutan ETA"
                >
                  <div className="flex items-center space-x-1">
                    <span>ETA & BAYAR LINER</span>
                    <ArrowUpDown className="w-3.5 h-3.5 text-amber-400" />
                  </div>
                </th>
                <th className="py-3 px-4">STATUS DO</th>
                <th className="py-3 px-4">AGING PROSES DO</th>
                <th className="py-3 px-4 text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {sortedPendingDoShipments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                    <p className="text-sm font-semibold text-slate-700">Tidak ada Delivery Order (DO) Pending pada kategori ini!</p>
                    <p className="text-xs text-slate-400 mt-0.5">Semua DO telah terbit atau tidak sesuai kriteria filter status arrival.</p>
                  </td>
                </tr>
              ) : (
                sortedPendingDoShipments.map((s) => {
                  const agingDays = typeof s.agingDoProcessDays === 'number' ? s.agingDoProcessDays : parseInt(String(s.agingDoProcessDays || '0'), 10) || 0;
                  const arrUpper = (s.statusArrival || '').toUpperCase();
                  const isAtPort = arrUpper.includes('AT PORT') || arrUpper.includes('PORT');
                  const isOnVessel = arrUpper.includes('ON VESSEL') || arrUpper.includes('VESSEL');

                  return (
                    <tr key={s.id} className={`hover:bg-amber-50/40 transition ${isAtPort ? 'bg-rose-50/20' : ''}`}>
                      <td className="py-3 px-4 font-mono">
                        <button
                          onClick={() => onSelectShipment(s)}
                          className="font-bold text-blue-700 hover:underline text-left block"
                        >
                          {s.mjob}
                        </button>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          AJU: {s.pibAju || '-'} ({s.typeBc || 'BC 2.0'})
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 truncate max-w-[180px]" title={s.customer}>
                          {s.customer}
                        </div>
                        <span className="text-[10px] text-slate-400">CSO: {s.cso || '-'}</span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800 truncate max-w-[140px]" title={s.liner}>
                          {s.liner || '-'}
                        </div>
                        <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold mt-0.5 ${
                          s.mode === 'FCL' ? 'bg-blue-100 text-blue-800' :
                          s.mode === 'LCL' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {s.mode}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {isAtPort ? (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300 shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-ping"></span>
                            <span>AT PORT</span>
                          </span>
                        ) : isOnVessel ? (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                            <Ship className="w-3 h-3 text-blue-600" />
                            <span>ON VESSEL</span>
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                            {s.statusArrival || '-'}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px]">
                        <div className="font-semibold text-slate-900">ETA: {s.eta || '-'}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          Liner: <span className={s.statusPaymentLiner === 'PAYMENT DONE' ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                            {s.statusPaymentLiner || '-'}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          <Clock className="w-3 h-3 text-amber-600 animate-pulse" />
                          <span>{s.statusDo || 'WAITING DO'}</span>
                        </span>
                        {s.doReady && (
                          <div className="text-[10px] text-slate-400 mt-0.5">Ready: {s.doReady}</div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-extrabold ${
                          agingDays > 3 ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                          agingDays > 1 ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {agingDays} Hari
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => onSelectShipment(s)}
                          className="px-2.5 py-1 bg-amber-100 hover:bg-amber-600 hover:text-white text-amber-900 rounded-lg text-xs transition font-semibold cursor-pointer"
                        >
                          Detail DO
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Status Waiting EOR Monitoring Section */}
      <div className="bg-white rounded-2xl border border-rose-200/90 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-rose-50/70 via-pink-50/30 to-white flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="p-2.5 bg-rose-500 text-white rounded-xl shadow-md shadow-rose-500/20 mt-0.5">
              <Hourglass className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <h3 className="text-base font-bold text-slate-900">Status Waiting EOR (Empty Return Order) Monitoring</h3>
                <span className="bg-rose-100 text-rose-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-rose-200">
                  {metrics.waitingEorCount} Job Waiting EOR
                </span>
                <span className="bg-rose-50 text-rose-900 text-[10px] font-semibold px-2 py-0.5 rounded border border-rose-200/80">
                  Rata-rata Aging: {metrics.avgAgingEorDays} Hari
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Pemantauan pengembalian container kosong (EOR) untuk mencegah pengenaan biaya/denda demurrage & detention.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => onFilterByStatus({ statusEor: 'WAITING EOR' })}
              className="text-xs bg-rose-600 hover:bg-rose-700 text-white font-semibold px-3.5 py-1.5 rounded-lg transition shadow-sm flex items-center space-x-1 cursor-pointer"
            >
              <span>Buka Tabel Waiting EOR ({metrics.waitingEorCount})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-slate-300 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">MJOB / PIB</th>
                <th className="py-3 px-4">CUSTOMER & CSO</th>
                <th className="py-3 px-4">CONTAINER NO</th>
                <th className="py-3 px-4">DEPO / WAREHOUSE</th>
                <th className="py-3 px-4">STATUS EOR</th>
                <th className="py-3 px-4">EOR DATE & MAP</th>
                <th className="py-3 px-4">AGING EOR</th>
                <th className="py-3 px-4 text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {metrics.pendingEorShipments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                    <p className="text-sm font-semibold text-slate-700">Tidak ada Container yang Waiting EOR saat ini!</p>
                    <p className="text-xs text-slate-400 mt-0.5">Semua pengembalian kontainer (EOR) telah selesai (EOR DONE).</p>
                  </td>
                </tr>
              ) : (
                metrics.pendingEorShipments.map((s) => {
                  const eorAging = typeof s.agingEorDays === 'number' ? s.agingEorDays : parseInt(String(s.agingEorDays || '0'), 10) || 0;
                  return (
                    <tr key={s.id} className="hover:bg-rose-50/40 transition">
                      <td className="py-3 px-4 font-mono">
                        <button
                          onClick={() => onSelectShipment(s)}
                          className="font-bold text-rose-700 hover:underline text-left block"
                        >
                          {s.mjob}
                        </button>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          PIB: {s.pibAju || '-'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 truncate max-w-[180px]" title={s.customer}>
                          {s.customer}
                        </div>
                        <span className="text-[10px] text-slate-400">CSO: {s.cso || '-'}</span>
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <div className="font-semibold text-slate-800">{s.containerNo || '-'}</div>
                        <span className="text-[10px] text-slate-500">20': {s.c20 || 0} | 40': {s.c40 || 0}</span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800 truncate max-w-[200px]" title={s.depoContainerWarehouse}>
                          {s.depoContainerWarehouse || '-'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-900 border border-rose-300">
                          <Hourglass className="w-3 h-3 text-rose-600 animate-pulse" />
                          <span>{s.statusEor || 'WAITING EOR'}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[11px]">
                        <div className="font-medium text-slate-800">EOR Date: {s.eorDate || '-'}</div>
                        <div className="text-[10px] text-slate-500">Map: {s.fillingEorMap || '-'} | Cond: {s.condition || '-'}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-extrabold ${
                          eorAging > 10 ? 'bg-rose-600 text-white shadow-xs' :
                          eorAging > 5 ? 'bg-amber-100 text-amber-900 border border-amber-300' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {eorAging} Hari
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => onSelectShipment(s)}
                          className="px-2.5 py-1 bg-rose-100 hover:bg-rose-600 hover:text-white text-rose-900 rounded-lg text-xs transition font-semibold cursor-pointer"
                        >
                          Detail EOR
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Status Delivery Monitoring Section */}
      <div className="bg-white rounded-2xl border border-emerald-200/90 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-emerald-50/70 via-teal-50/30 to-white flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-md shadow-emerald-600/20 mt-0.5">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <h3 className="text-base font-bold text-slate-900">Status Delivery (Pengiriman Cargo) Monitoring</h3>
                <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-amber-200">
                  {metrics.waitingDeliveryCount} Waiting Delivery
                </span>
                <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-200">
                  {metrics.deliveredCount} Delivered
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Pemantauan jadwal dan pelaksanaan pengiriman armada dari pelabuhan/depo ke gudang tujuan customer.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => onFilterByStatus({ statusDelivery: 'WAITING DELIVERY' })}
              className="text-xs bg-amber-600 hover:bg-amber-700 text-white font-semibold px-3 py-1.5 rounded-lg transition shadow-sm flex items-center space-x-1 cursor-pointer"
            >
              <span>Filter Waiting Delivery ({metrics.waitingDeliveryCount})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onFilterByStatus({ statusDelivery: 'DELIVERED' })}
              className="text-xs bg-emerald-700 hover:bg-emerald-800 text-white font-semibold px-3 py-1.5 rounded-lg transition shadow-sm flex items-center space-x-1 cursor-pointer"
            >
              <span>Lihat Delivered ({metrics.deliveredCount})</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-slate-300 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">MJOB / PIB</th>
                <th className="py-3 px-4">CUSTOMER & CSO</th>
                <th className="py-3 px-4">MODE & LINER</th>
                <th className="py-3 px-4">PLAN DELIVERY</th>
                <th className="py-3 px-4">DELIVERY DATE</th>
                <th className="py-3 px-4">STATUS DELIVERY</th>
                <th className="py-3 px-4 text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {metrics.pendingDeliveryShipments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                    <p className="text-sm font-semibold text-slate-700">Tidak ada pengiriman (Delivery) yang pending saat ini!</p>
                  </td>
                </tr>
              ) : (
                metrics.pendingDeliveryShipments.map((s) => (
                  <tr key={s.id} className="hover:bg-emerald-50/30 transition">
                    <td className="py-3 px-4 font-mono">
                      <button
                        onClick={() => onSelectShipment(s)}
                        className="font-bold text-emerald-700 hover:underline text-left block"
                      >
                        {s.mjob}
                      </button>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        PIB: {s.pibAju || '-'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 truncate max-w-[180px]" title={s.customer}>
                        {s.customer}
                      </div>
                      <span className="text-[10px] text-slate-400">CSO: {s.cso || '-'}</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{s.liner || '-'}</div>
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold mt-0.5 ${
                        s.mode === 'FCL' ? 'bg-blue-100 text-blue-800' :
                        s.mode === 'LCL' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {s.mode}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      <div className="font-semibold text-slate-800">{s.planDelivery || '-'}</div>
                      <span className="text-[10px] text-slate-400">EIR: {s.eirReady || '-'}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      <div className="font-semibold text-slate-800">{s.deliveryDate || '-'}</div>
                      <span className="text-[10px] text-slate-400">Bln: {s.monthDelivery || '-'}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                        <Truck className="w-3 h-3 text-amber-600 animate-pulse" />
                        <span>{s.statusDelivery || 'WAITING DELIVERY'}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => onSelectShipment(s)}
                        className="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-600 hover:text-white text-emerald-900 rounded-lg text-xs transition font-semibold cursor-pointer"
                      >
                        Detail Delivery
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Priority Action Needed Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-500" />
              <span>Shipment Aktif Perlu Pemantauan Segera</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Shipment yang masih dalam perjalanan, menunggu invoice, atau menunggu submit PI
            </p>
          </div>
          <button
            onClick={() => onFilterByStatus({})}
            className="text-xs text-blue-600 font-semibold hover:text-blue-700 flex items-center space-x-1"
          >
            <span>Lihat Semua Data ({shipments.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                <th className="py-3 px-4">MJOB / PIB</th>
                <th className="py-3 px-4">CUSTOMER</th>
                <th className="py-3 px-4">MODE & CONTAINER</th>
                <th className="py-3 px-4">STATUS ARRIVAL</th>
                <th className="py-3 px-4">STATUS DO / SPPB</th>
                <th className="py-3 px-4">STATUS INVOICE</th>
                <th className="py-3 px-4 text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {actionNeededShipments.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-4 font-mono font-medium text-blue-700">
                    <div>{s.mjob}</div>
                    <span className="text-[10px] text-slate-400 font-normal">PIB: {s.pibAju || '-'} ({s.typeBc || 'BC 2.0'})</span>
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-800">
                    <div className="truncate max-w-[200px]" title={s.customer}>{s.customer}</div>
                    <span className="text-[10px] text-slate-400">CSO: {s.cso} | Liner: {s.liner}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold mr-2 ${
                      s.mode === 'FCL' ? 'bg-blue-100 text-blue-800' :
                      s.mode === 'LCL' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {s.mode}
                    </span>
                    <span className="text-slate-600 text-[11px] font-mono">{s.containerNo || 'N/A'}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      s.statusArrival === 'AT PORT' ? 'bg-cyan-100 text-cyan-800' :
                      s.statusArrival === 'ON VESSEL' ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {s.statusArrival || 'N/A'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-700">
                    <div>{s.statusDo || '-'}</div>
                    <span className="text-[10px] text-slate-400">{s.statusSppb || '-'}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${
                      s.statusInvoice?.includes('COMPLETED') ? 'bg-emerald-100 text-emerald-800' :
                      s.statusInvoice?.includes('WAITING SUBMIT PI') ? 'bg-amber-100 text-amber-900 border border-amber-300' :
                      s.statusInvoice?.includes('READY SUBMIT TO BILLING') ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-800'
                    }`}>
                      {s.statusInvoice}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => onSelectShipment(s)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 rounded-lg text-xs transition font-medium cursor-pointer"
                    >
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
