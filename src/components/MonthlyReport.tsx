import React, { useMemo, useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, Legend 
} from 'recharts';
import { 
  Calendar, 
  UserCheck, 
  Box, 
  FileText, 
  Filter, 
  BarChart3, 
  Table, 
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Layers,
  Search,
  Plane,
  Ship,
  Building2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Users
} from 'lucide-react';
import { Shipment, FilterState } from '../types';
import { getShipmentMonthYearKey, formatMonthYearLabel } from '../utils/dateUtils';

interface MonthlyReportProps {
  shipments: Shipment[];
  onFilterByStatus: (statusFilter: Partial<FilterState>) => void;
  onSelectShipment: (shipment: Shipment) => void;
}

const COLORS = ['#2563eb', '#059669', '#d97706', '#dc2626', '#8b5cf6', '#0284c7', '#e11d48', '#0d9488'];

export const MonthlyReport: React.FC<MonthlyReportProps> = ({
  shipments,
  onFilterByStatus,
  onSelectShipment,
}) => {
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedCustomer, setSelectedCustomer] = useState<string>('ALL');
  const [selectedCso, setSelectedCso] = useState<string>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [csoSearch, setCsoSearch] = useState<string>('');
  const [customerSearch, setCustomerSearch] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'MONTHLY' | 'CUSTOMER' | 'CSO' | 'MATRIX'>('MONTHLY');
  const [expandedCustomer, setExpandedCustomer] = useState<string | null>(null);

  // Available Years
  const availableYears = useMemo(() => {
    const yearsSet = new Set<string>();
    shipments.forEach(s => {
      const { year } = getShipmentMonthYearKey(s);
      if (year) yearsSet.add(year);
    });
    return Array.from(yearsSet).sort().reverse();
  }, [shipments]);

  // Available Customers
  const availableCustomers = useMemo(() => {
    const custSet = new Set<string>();
    shipments.forEach(s => {
      if (s.customer && s.customer.trim() && s.customer !== '-') {
        custSet.add(s.customer.trim());
      }
    });
    return Array.from(custSet).sort((a, b) => a.localeCompare(b));
  }, [shipments]);

  // Available CSOs
  const availableCsos = useMemo(() => {
    const csoSet = new Set<string>();
    shipments.forEach(s => {
      if (s.cso && s.cso.trim() && s.cso !== '-') {
        csoSet.add(s.cso.trim().toUpperCase());
      }
    });
    return Array.from(csoSet).sort((a, b) => a.localeCompare(b));
  }, [shipments]);

  // Available Months (Formatted Keys)
  const availableMonths = useMemo(() => {
    const monthMap = new Map<string, string>();
    shipments.forEach(s => {
      const { key } = getShipmentMonthYearKey(s);
      const label = formatMonthYearLabel(key);
      monthMap.set(key, label);
    });
    return Array.from(monthMap.entries())
      .map(([key, label]) => ({ key, label }))
      .sort((a, b) => a.key.localeCompare(b.key));
  }, [shipments]);

  // Global Filtered Shipments
  const filteredShipments = useMemo(() => {
    return shipments.filter(s => {
      const { year, key } = getShipmentMonthYearKey(s);
      
      if (selectedYear !== 'ALL' && year !== selectedYear) return false;
      if (selectedCustomer !== 'ALL' && (s.customer || '').trim() !== selectedCustomer) return false;
      if (selectedCso !== 'ALL' && (s.cso || '').trim().toUpperCase() !== selectedCso) return false;
      if (selectedMonth !== 'ALL' && key !== selectedMonth) return false;

      return true;
    });
  }, [shipments, selectedYear, selectedCustomer, selectedCso, selectedMonth]);

  const hasActiveFilters = selectedCustomer !== 'ALL' || selectedCso !== 'ALL' || selectedMonth !== 'ALL' || selectedYear !== 'ALL';

  const handleResetFilters = () => {
    setSelectedCustomer('ALL');
    setSelectedCso('ALL');
    setSelectedMonth('ALL');
    setSelectedYear('ALL');
    setCsoSearch('');
    setCustomerSearch('');
  };

  // Monthly Aggregation Data
  const monthlyData = useMemo(() => {
    const monthMap: Record<string, {
      monthKey: string;
      label: string;
      totalShipments: number;
      c20: number;
      c40: number;
      totalBox: number;
      totalTeus: number;
      fclCount: number;
      lclCount: number;
      airCount: number;
      lclCbm: number;
      airKgs: number;
      completedCount: number;
      pendingDoCount: number;
      waitingEorCount: number;
      waitingDeliveryCount: number;
      csos: Set<string>;
      customers: Set<string>;
      shipments: Shipment[];
    }> = {};

    filteredShipments.forEach(s => {
      const { key } = getShipmentMonthYearKey(s);
      const label = formatMonthYearLabel(key);

      if (!monthMap[key]) {
        monthMap[key] = {
          monthKey: key,
          label,
          totalShipments: 0,
          c20: 0,
          c40: 0,
          totalBox: 0,
          totalTeus: 0,
          fclCount: 0,
          lclCount: 0,
          airCount: 0,
          lclCbm: 0,
          airKgs: 0,
          completedCount: 0,
          pendingDoCount: 0,
          waitingEorCount: 0,
          waitingDeliveryCount: 0,
          csos: new Set<string>(),
          customers: new Set<string>(),
          shipments: [],
        };
      }

      const m = monthMap[key];
      m.totalShipments++;
      m.shipments.push(s);

      const c20Val = Number(s.c20) || 0;
      const c40Val = Number(s.c40) || 0;
      m.c20 += c20Val;
      m.c40 += c40Val;
      m.totalBox += (c20Val + c40Val);
      m.totalTeus += (c20Val + (c40Val * 2));

      const modeUpper = (s.mode || '').toUpperCase();
      if (modeUpper.includes('FCL')) m.fclCount++;
      else if (modeUpper.includes('LCL')) m.lclCount++;
      else if (modeUpper.includes('AIR')) m.airCount++;

      const cbmVal = parseFloat(String(s.cbm || '0').replace(/\s/g, '').replace(',', '.')) || 0;
      const kgsVal = parseFloat(String(s.kgs || '0').replace(/\s/g, '').replace(',', '.')) || 0;
      m.lclCbm += cbmVal;
      m.airKgs += kgsVal;

      if ((s.statusInvoice || '').toUpperCase() === 'COMPLETED' || (s.statusShipment || '').toUpperCase() === 'COMPLETE') {
        m.completedCount++;
      }

      if ((s.statusDo || '').toUpperCase() === 'WAITING DO') {
        m.pendingDoCount++;
      }

      const eorStatus = (s.statusEor || '').toUpperCase();
      if (eorStatus.includes('WAITING') || eorStatus === 'WAITING EOR') {
        m.waitingEorCount++;
      }

      const deliveryStatus = (s.statusDelivery || '').toUpperCase();
      if (deliveryStatus.includes('WAITING')) {
        m.waitingDeliveryCount++;
      }

      if (s.cso && s.cso.trim() !== '' && s.cso !== '-') {
        m.csos.add(s.cso.trim().toUpperCase());
      }

      if (s.customer && s.customer.trim() !== '' && s.customer !== '-') {
        m.customers.add(s.customer.trim());
      }
    });

    return Object.values(monthMap).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  }, [filteredShipments]);

  // Customer Aggregation Data
  const customerData = useMemo(() => {
    const custMap: Record<string, {
      customerName: string;
      totalShipments: number;
      c20: number;
      c40: number;
      totalBox: number;
      totalTeus: number;
      fclCount: number;
      lclCount: number;
      airCount: number;
      lclCbm: number;
      airKgs: number;
      completedCount: number;
      pendingDoCount: number;
      csos: Set<string>;
      monthlyMap: Record<string, { 
        monthKey: string; 
        label: string; 
        shipments: number; 
        c20: number; 
        c40: number; 
        totalBox: number; 
        totalTeus: number; 
        lclCbm: number; 
        airKgs: number;
        fclCount: number;
        lclCount: number;
        airCount: number;
        csos: Set<string>;
      }>;
      shipments: Shipment[];
    }> = {};

    filteredShipments.forEach(s => {
      const cust = (s.customer && s.customer.trim() !== '' && s.customer !== '-') ? s.customer.trim() : 'TANPA CUSTOMER';
      const { key } = getShipmentMonthYearKey(s);
      const monthLabel = formatMonthYearLabel(key);

      if (!custMap[cust]) {
        custMap[cust] = {
          customerName: cust,
          totalShipments: 0,
          c20: 0,
          c40: 0,
          totalBox: 0,
          totalTeus: 0,
          fclCount: 0,
          lclCount: 0,
          airCount: 0,
          lclCbm: 0,
          airKgs: 0,
          completedCount: 0,
          pendingDoCount: 0,
          csos: new Set<string>(),
          monthlyMap: {},
          shipments: [],
        };
      }

      const item = custMap[cust];
      item.totalShipments++;
      item.shipments.push(s);

      const c20Val = Number(s.c20) || 0;
      const c40Val = Number(s.c40) || 0;
      const boxCount = c20Val + c40Val;
      const teusCount = c20Val + (c40Val * 2);

      item.c20 += c20Val;
      item.c40 += c40Val;
      item.totalBox += boxCount;
      item.totalTeus += teusCount;

      const modeUpper = (s.mode || '').toUpperCase();
      let isFcl = false, isLcl = false, isAir = false;
      if (modeUpper.includes('FCL')) { item.fclCount++; isFcl = true; }
      else if (modeUpper.includes('LCL')) { item.lclCount++; isLcl = true; }
      else if (modeUpper.includes('AIR')) { item.airCount++; isAir = true; }

      const cbmVal = parseFloat(String(s.cbm || '0').replace(/\s/g, '').replace(',', '.')) || 0;
      const kgsVal = parseFloat(String(s.kgs || '0').replace(/\s/g, '').replace(',', '.')) || 0;
      item.lclCbm += cbmVal;
      item.airKgs += kgsVal;

      if ((s.statusInvoice || '').toUpperCase() === 'COMPLETED' || (s.statusShipment || '').toUpperCase() === 'COMPLETE') {
        item.completedCount++;
      }

      if ((s.statusDo || '').toUpperCase() === 'WAITING DO') {
        item.pendingDoCount++;
      }

      if (s.cso && s.cso.trim() !== '' && s.cso !== '-') {
        item.csos.add(s.cso.trim().toUpperCase());
      }

      // Monthly map per customer
      if (!item.monthlyMap[key]) {
        item.monthlyMap[key] = {
          monthKey: key,
          label: monthLabel,
          shipments: 0,
          c20: 0,
          c40: 0,
          totalBox: 0,
          totalTeus: 0,
          lclCbm: 0,
          airKgs: 0,
          fclCount: 0,
          lclCount: 0,
          airCount: 0,
          csos: new Set<string>()
        };
      }

      const mItem = item.monthlyMap[key];
      mItem.shipments++;
      mItem.c20 += c20Val;
      mItem.c40 += c40Val;
      mItem.totalBox += boxCount;
      mItem.totalTeus += teusCount;
      mItem.lclCbm += cbmVal;
      mItem.airKgs += kgsVal;
      if (isFcl) mItem.fclCount++;
      if (isLcl) mItem.lclCount++;
      if (isAir) mItem.airCount++;
      if (s.cso && s.cso.trim() !== '' && s.cso !== '-') {
        mItem.csos.add(s.cso.trim().toUpperCase());
      }
    });

    let list = Object.values(custMap).sort((a, b) => b.totalShipments - a.totalShipments);

    if (customerSearch.trim()) {
      const q = customerSearch.toLowerCase();
      list = list.filter(c => c.customerName.toLowerCase().includes(q));
    }

    return list;
  }, [filteredShipments, customerSearch]);

  // CSO Aggregation Data
  const csoData = useMemo(() => {
    const csoMap: Record<string, {
      csoName: string;
      totalShipments: number;
      c20: number;
      c40: number;
      totalBox: number;
      totalTeus: number;
      fclCount: number;
      lclCount: number;
      airCount: number;
      lclCbm: number;
      airKgs: number;
      completedCount: number;
      pendingDoCount: number;
      customers: Set<string>;
      monthlyMap: Record<string, { shipments: number; boxes: number }>;
      shipments: Shipment[];
    }> = {};

    filteredShipments.forEach(s => {
      const cso = (s.cso && s.cso.trim() !== '' && s.cso !== '-') ? s.cso.trim().toUpperCase() : 'BELUM DITETAPKAN';
      const { key } = getShipmentMonthYearKey(s);

      if (!csoMap[cso]) {
        csoMap[cso] = {
          csoName: cso,
          totalShipments: 0,
          c20: 0,
          c40: 0,
          totalBox: 0,
          totalTeus: 0,
          fclCount: 0,
          lclCount: 0,
          airCount: 0,
          lclCbm: 0,
          airKgs: 0,
          completedCount: 0,
          pendingDoCount: 0,
          customers: new Set<string>(),
          monthlyMap: {},
          shipments: [],
        };
      }

      const item = csoMap[cso];
      item.totalShipments++;
      item.shipments.push(s);

      const c20Val = Number(s.c20) || 0;
      const c40Val = Number(s.c40) || 0;
      const boxCount = c20Val + c40Val;

      item.c20 += c20Val;
      item.c40 += c40Val;
      item.totalBox += boxCount;
      item.totalTeus += (c20Val + (c40Val * 2));

      const modeUpper = (s.mode || '').toUpperCase();
      if (modeUpper.includes('FCL')) item.fclCount++;
      else if (modeUpper.includes('LCL')) item.lclCount++;
      else if (modeUpper.includes('AIR')) item.airCount++;

      const cbmVal = parseFloat(String(s.cbm || '0').replace(/\s/g, '').replace(',', '.')) || 0;
      const kgsVal = parseFloat(String(s.kgs || '0').replace(/\s/g, '').replace(',', '.')) || 0;
      item.lclCbm += cbmVal;
      item.airKgs += kgsVal;

      if ((s.statusInvoice || '').toUpperCase() === 'COMPLETED' || (s.statusShipment || '').toUpperCase() === 'COMPLETE') {
        item.completedCount++;
      }

      if ((s.statusDo || '').toUpperCase() === 'WAITING DO') {
        item.pendingDoCount++;
      }

      if (s.customer && s.customer.trim() !== '' && s.customer !== '-') {
        item.customers.add(s.customer.trim());
      }

      if (!item.monthlyMap[key]) {
        item.monthlyMap[key] = { shipments: 0, boxes: 0 };
      }
      item.monthlyMap[key].shipments++;
      item.monthlyMap[key].boxes += boxCount;
    });

    let list = Object.values(csoMap).sort((a, b) => b.totalShipments - a.totalShipments);

    if (csoSearch.trim()) {
      const q = csoSearch.toLowerCase();
      list = list.filter(c => c.csoName.toLowerCase().includes(q));
    }

    return list;
  }, [filteredShipments, csoSearch]);

  // Totals for top cards
  const summaryTotals = useMemo(() => {
    let totalDocs = 0;
    let totalC20 = 0;
    let totalC40 = 0;
    let totalBox = 0;
    let totalTeus = 0;
    let totalLclCbm = 0;
    let totalAirKgs = 0;
    let totalCompleted = 0;

    filteredShipments.forEach(s => {
      totalDocs++;
      const c20Val = Number(s.c20) || 0;
      const c40Val = Number(s.c40) || 0;
      totalC20 += c20Val;
      totalC40 += c40Val;
      totalBox += (c20Val + c40Val);
      totalTeus += (c20Val + (c40Val * 2));

      const cbmVal = parseFloat(String(s.cbm || '0').replace(/\s/g, '').replace(',', '.')) || 0;
      const kgsVal = parseFloat(String(s.kgs || '0').replace(/\s/g, '').replace(',', '.')) || 0;
      totalLclCbm += cbmVal;
      totalAirKgs += kgsVal;

      if ((s.statusInvoice || '').toUpperCase() === 'COMPLETED' || (s.statusShipment || '').toUpperCase() === 'COMPLETE') {
        totalCompleted++;
      }
    });

    const topCso = csoData.length > 0 ? csoData[0] : null;
    const topCustomer = customerData.length > 0 ? customerData[0] : null;

    return {
      totalDocs,
      totalC20,
      totalC40,
      totalBox,
      totalTeus,
      totalLclCbm,
      totalAirKgs,
      totalCompleted,
      completionRate: totalDocs > 0 ? ((totalCompleted / totalDocs) * 100).toFixed(0) : '0',
      topCsoName: topCso ? topCso.csoName : '-',
      topCsoDocs: topCso ? topCso.totalShipments : 0,
      topCustomerName: topCustomer ? topCustomer.customerName : '-',
      topCustomerDocs: topCustomer ? topCustomer.totalShipments : 0,
    };
  }, [filteredShipments, csoData, customerData]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden space-y-0">
      {/* Header Section */}
      <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start space-x-3">
          <div className="p-2.5 bg-gradient-to-br from-blue-500 to-indigo-600 text-white rounded-xl shadow-md shadow-blue-500/20 mt-0.5">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2 flex-wrap gap-y-1">
              <h3 className="text-lg font-bold text-white tracking-tight">Laporan Rekapitulasi Bulanan, Customer & CSO</h3>
              <span className="bg-blue-500/20 text-blue-300 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-blue-400/30">
                Laporan MJOB, Container, LCL & AIR
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Analisis rekapitulasi shipment berdasarkan Customer, CSO, Container (20', 40', TEU), Volume LCL (CBM), dan Airfreight (KGS).
            </p>
          </div>
        </div>

        {/* Tab Buttons */}
        <div className="bg-slate-800/90 p-1 rounded-xl border border-slate-700 flex flex-wrap items-center gap-1">
          <button
            onClick={() => setActiveTab('MONTHLY')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
              activeTab === 'MONTHLY' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Report Bulanan</span>
          </button>

          <button
            onClick={() => setActiveTab('CUSTOMER')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
              activeTab === 'CUSTOMER' ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Report Per Customer ({customerData.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('CSO')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
              activeTab === 'CSO' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Dokumen Per CSO ({csoData.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('MATRIX')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer ${
              activeTab === 'MATRIX' ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
            }`}
          >
            <Table className="w-3.5 h-3.5" />
            <span>Matriks CSO x Bulan</span>
          </button>
        </div>
      </div>

      {/* Global Filter Bar: Customer, CSO, Month, Year */}
      <div className="bg-slate-900 p-3 px-5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-white">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-slate-400 font-bold flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-blue-400" />
            <span>Filter Laporan:</span>
          </span>

          {/* Customer Filter */}
          <div className="flex items-center space-x-1 bg-slate-800 p-1 rounded-lg border border-slate-700">
            <Building2 className="w-3.5 h-3.5 text-teal-400 ml-1" />
            <select
              value={selectedCustomer}
              onChange={(e) => setSelectedCustomer(e.target.value)}
              className="bg-slate-900 text-white text-xs font-semibold px-2 py-0.5 rounded outline-none cursor-pointer border border-slate-700 max-w-[160px]"
            >
              <option value="ALL">Semua Customer ({availableCustomers.length})</option>
              {availableCustomers.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* CSO Filter */}
          <div className="flex items-center space-x-1 bg-slate-800 p-1 rounded-lg border border-slate-700">
            <UserCheck className="w-3.5 h-3.5 text-indigo-400 ml-1" />
            <select
              value={selectedCso}
              onChange={(e) => setSelectedCso(e.target.value)}
              className="bg-slate-900 text-white text-xs font-semibold px-2 py-0.5 rounded outline-none cursor-pointer border border-slate-700 max-w-[140px]"
            >
              <option value="ALL">Semua CSO ({availableCsos.length})</option>
              {availableCsos.map(c => (
                <option key={c} value={c}>CSO {c}</option>
              ))}
            </select>
          </div>

          {/* Month Filter */}
          <div className="flex items-center space-x-1 bg-slate-800 p-1 rounded-lg border border-slate-700">
            <Calendar className="w-3.5 h-3.5 text-amber-400 ml-1" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-slate-900 text-white text-xs font-semibold px-2 py-0.5 rounded outline-none cursor-pointer border border-slate-700"
            >
              <option value="ALL">Semua Bulan</option>
              {availableMonths.map(m => (
                <option key={m.key} value={m.key}>{m.label}</option>
              ))}
            </select>
          </div>

          {/* Year Filter */}
          <div className="flex items-center space-x-1 bg-slate-800 p-1 rounded-lg border border-slate-700">
            <span className="text-slate-400 font-semibold ml-1">Thn:</span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="bg-slate-900 text-white text-xs font-semibold px-2 py-0.5 rounded outline-none cursor-pointer border border-slate-700"
            >
              <option value="ALL">Semua Tahun</option>
              {availableYears.map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          {/* Reset Filters button */}
          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              className="px-2.5 py-1 bg-rose-600/80 hover:bg-rose-600 text-white rounded-lg font-bold text-xs transition flex items-center space-x-1 cursor-pointer shadow-2xs"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>

        <div className="text-[11px] text-slate-400 font-medium">
          Data Hasil Filter: <span className="font-bold text-white">{filteredShipments.length} MJOB</span>
        </div>
      </div>

      {/* Top Key Metrics Banner */}
      <div className="grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-slate-50/80 border-b border-slate-200 text-xs">
        <div className="p-4 px-5 flex items-center space-x-3">
          <div className="p-2.5 bg-blue-100 text-blue-800 rounded-xl">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <span className="text-slate-500 font-medium block">Total MJOB / Shipment</span>
            <div className="text-lg font-black text-slate-900 flex items-baseline gap-1">
              <span>{summaryTotals.totalDocs} Job</span>
            </div>
            <span className="text-[10px] text-slate-500 block">
              Customer: {selectedCustomer === 'ALL' ? 'Semua' : selectedCustomer}
            </span>
          </div>
        </div>

        <div className="p-4 px-5 flex items-center space-x-3">
          <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl">
            <Box className="w-5 h-5" />
          </div>
          <div>
            <span className="text-slate-500 font-medium block">Total Container (FCL)</span>
            <div className="text-lg font-black text-slate-900 flex items-baseline gap-1">
              <span>{summaryTotals.totalBox} Box</span>
              <span className="text-xs font-bold text-emerald-700">({summaryTotals.totalTeus} TEU)</span>
            </div>
            <span className="text-[10px] text-slate-500 block">
              20': {summaryTotals.totalC20} | 40': {summaryTotals.totalC40}
            </span>
          </div>
        </div>

        <div className="p-4 px-5 flex items-center space-x-3">
          <div className="p-2.5 bg-teal-100 text-teal-800 rounded-xl">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="text-slate-500 font-medium block">Total Volume LCL</span>
            <div className="text-lg font-black text-teal-900 flex items-baseline gap-1">
              <span>{summaryTotals.totalLclCbm.toLocaleString('id-ID', { maximumFractionDigits: 2 })}</span>
              <span className="text-xs font-bold text-teal-700">CBM</span>
            </div>
            <span className="text-[10px] text-slate-500 block">Kubikasi Barang LCL</span>
          </div>
        </div>

        <div className="p-4 px-5 flex items-center space-x-3">
          <div className="p-2.5 bg-sky-100 text-sky-800 rounded-xl">
            <Plane className="w-5 h-5" />
          </div>
          <div>
            <span className="text-slate-500 font-medium block">Total Airfreight</span>
            <div className="text-lg font-black text-sky-900 flex items-baseline gap-1">
              <span>{summaryTotals.totalAirKgs.toLocaleString('id-ID', { maximumFractionDigits: 1 })}</span>
              <span className="text-xs font-bold text-sky-700">KGS</span>
            </div>
            <span className="text-[10px] text-slate-500 block">Berat Udara</span>
          </div>
        </div>

        <div className="p-4 px-5 flex items-center space-x-3 col-span-2 lg:col-span-1">
          <div className="p-2.5 bg-indigo-100 text-indigo-800 rounded-xl">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <span className="text-slate-500 font-medium block">Top Customer & CSO</span>
            <div className="text-xs font-extrabold text-indigo-900 flex items-center gap-1 truncate max-w-[160px]" title={summaryTotals.topCustomerName}>
              <span>{summaryTotals.topCustomerName}</span>
            </div>
            <span className="text-[10px] text-slate-500 block">
              CSO Top: {summaryTotals.topCsoName} ({summaryTotals.topCsoDocs} Job)
            </span>
          </div>
        </div>
      </div>

      {/* Tab 1: Monthly Summary Report */}
      {activeTab === 'MONTHLY' && (
        <div className="p-5 space-y-6">
          {/* Chart Section */}
          <div className="bg-slate-50/70 rounded-xl p-4 border border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-blue-600" />
                  <span>Grafik Tren Bulanan: Shipment (MJOB), Container Box, & Volume LCL (CBM)</span>
                </h4>
                <p className="text-xs text-slate-500">Perbandingan jumlah shipment dan volume muatan per bulan</p>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="totalShipments" name="Jumlah MJOB / Shipment" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="totalBox" name="Jumlah Container Box" fill="#059669" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="totalTeus" name="Total TEUs" fill="#d97706" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="lclCbm" name="LCL Volume (CBM)" fill="#0d9488" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Monthly Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 text-slate-200 font-semibold border-b border-slate-800">
                  <th className="py-3.5 px-4">PERIODE BULAN</th>
                  <th className="py-3.5 px-4 text-center">TOTAL SHIPMENT (MJOB)</th>
                  <th className="py-3.5 px-4 text-center">CONTAINER (20' / 40')</th>
                  <th className="py-3.5 px-4 text-center">TOTAL BOX / TEU</th>
                  <th className="py-3.5 px-4 text-center">LCL (CBM)</th>
                  <th className="py-3.5 px-4 text-center">AIR (KGS)</th>
                  <th className="py-3.5 px-4 text-center">CUSTOMER & CSO AKTIF</th>
                  <th className="py-3.5 px-4 text-center">STATUS COMPLETED</th>
                  <th className="py-3.5 px-4 text-right">AKSI FILTER</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 bg-white">
                {monthlyData.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      Tidak ada data shipment pada periode/filter ini.
                    </td>
                  </tr>
                ) : (
                  monthlyData.map((m) => {
                    const compPercent = m.totalShipments > 0 ? ((m.completedCount / m.totalShipments) * 100).toFixed(0) : '0';
                    return (
                      <tr key={m.monthKey} className="hover:bg-blue-50/40 transition">
                        <td className="py-3.5 px-4 font-bold text-slate-900 flex items-center space-x-2">
                          <Calendar className="w-4 h-4 text-blue-600" />
                          <span>{m.label}</span>
                        </td>

                        <td className="py-3.5 px-4 text-center font-extrabold text-blue-700 text-sm">
                          {m.totalShipments} Job
                        </td>

                        <td className="py-3.5 px-4 text-center font-semibold text-slate-800">
                          20': {m.c20} | 40': {m.c40}
                        </td>

                        <td className="py-3.5 px-4 text-center font-bold text-emerald-800 bg-emerald-50/30">
                          {m.totalBox} Box ({m.totalTeus} TEU)
                        </td>

                        <td className="py-3.5 px-4 text-center font-semibold text-teal-800">
                          {m.lclCbm > 0 ? `${m.lclCbm.toFixed(2)} CBM` : '-'}
                        </td>

                        <td className="py-3.5 px-4 text-center font-semibold text-sky-800">
                          {m.airKgs > 0 ? `${m.airKgs.toFixed(1)} Kg` : '-'}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center space-x-1.5">
                            <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-700 font-bold border border-teal-100 text-[10px]">
                              {m.customers.size} Customer
                            </span>
                            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold border border-indigo-100 text-[10px]">
                              {m.csos.size} CSO
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            Number(compPercent) === 100 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-800'
                          }`}>
                            {m.completedCount}/{m.totalShipments} ({compPercent}%)
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => setSelectedMonth(m.monthKey)}
                            className="px-2.5 py-1 bg-blue-100 hover:bg-blue-600 hover:text-white text-blue-900 rounded-lg text-xs font-semibold transition flex items-center space-x-1 ml-auto cursor-pointer"
                          >
                            <span>Filter Bulan</span>
                            <ArrowRight className="w-3.5 h-3.5" />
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
      )}

      {/* Tab 2: Customer Monthly & Cargo Report */}
      {activeTab === 'CUSTOMER' && (
        <div className="p-5 space-y-5">
          {/* Search Bar & Top Indicator */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari Nama Customer..."
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-white text-xs border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-teal-500 text-slate-800 font-medium"
              />
            </div>
            <div className="text-xs text-slate-600 font-medium flex items-center gap-2">
              <span>Menampilkan <strong className="text-teal-700">{customerData.length} Customer</strong></span>
              <span className="text-slate-300">|</span>
              <span className="text-slate-500">Klik "Rincian Bulanan" untuk melihat breakdown per bulan</span>
            </div>
          </div>

          {/* Customer Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 text-slate-200 font-semibold border-b border-slate-800">
                  <th className="py-3.5 px-4">NAMA CUSTOMER</th>
                  <th className="py-3.5 px-4">CSO HANDLED</th>
                  <th className="py-3.5 px-4 text-center">TOTAL SHIPMENT (MJOB)</th>
                  <th className="py-3.5 px-4 text-center">CONTAINER (20' / 40')</th>
                  <th className="py-3.5 px-4 text-center">TOTAL BOX / TEU</th>
                  <th className="py-3.5 px-4 text-center">VOLUME LCL</th>
                  <th className="py-3.5 px-4 text-center">BERAT AIRFREIGHT</th>
                  <th className="py-3.5 px-4 text-center">MODE SHIPMENT</th>
                  <th className="py-3.5 px-4 text-right">RINCIAN & AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 bg-white">
                {customerData.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      Tidak ada data customer yang cocok dengan kriteria pencarian/filter.
                    </td>
                  </tr>
                ) : (
                  customerData.map((cust) => {
                    const isExpanded = expandedCustomer === cust.customerName;
                    const csoList = Array.from(cust.csos);
                    const monthsCount = Object.keys(cust.monthlyMap).length;

                    return (
                      <React.Fragment key={cust.customerName}>
                        <tr className="hover:bg-teal-50/30 transition">
                          <td className="py-3.5 px-4 font-bold text-slate-900">
                            <div className="flex items-center space-x-2">
                              <Building2 className="w-4 h-4 text-teal-600 flex-shrink-0" />
                              <span className="text-sm text-slate-900">{cust.customerName}</span>
                            </div>
                            <span className="text-[10px] text-slate-400 font-normal block mt-0.5">
                              Aktif di {monthsCount} Bulan Periode
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1">
                              {csoList.length === 0 ? (
                                <span className="text-slate-400 text-[11px]">-</span>
                              ) : (
                                csoList.map(c => (
                                  <span key={c} className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 font-extrabold text-[10px] border border-indigo-100">
                                    CSO {c}
                                  </span>
                                ))
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-center font-extrabold text-teal-700 text-sm">
                            {cust.totalShipments} Job
                          </td>

                          <td className="py-3.5 px-4 text-center font-medium text-slate-800">
                            20': {cust.c20} | 40': {cust.c40}
                          </td>

                          <td className="py-3.5 px-4 text-center font-bold text-emerald-800 bg-emerald-50/40">
                            {cust.totalBox} Box ({cust.totalTeus} TEU)
                          </td>

                          <td className="py-3.5 px-4 text-center font-semibold text-teal-800">
                            {cust.lclCbm > 0 ? (
                              <span className="px-2 py-0.5 bg-teal-50 text-teal-800 rounded font-bold border border-teal-200">
                                {cust.lclCbm.toFixed(2)} m³
                              </span>
                            ) : (
                              <span className="text-slate-400 text-[11px]">-</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-center font-semibold text-sky-800">
                            {cust.airKgs > 0 ? (
                              <span className="px-2 py-0.5 bg-sky-50 text-sky-800 rounded font-bold border border-sky-200">
                                {cust.airKgs.toFixed(1)} Kg
                              </span>
                            ) : (
                              <span className="text-slate-400 text-[11px]">-</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-center text-[10px] font-semibold">
                            <div className="flex items-center justify-center space-x-1">
                              {cust.fclCount > 0 && <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded">{cust.fclCount} FCL</span>}
                              {cust.lclCount > 0 && <span className="px-1.5 py-0.5 bg-teal-100 text-teal-800 rounded">{cust.lclCount} LCL</span>}
                              {cust.airCount > 0 && <span className="px-1.5 py-0.5 bg-sky-100 text-sky-800 rounded">{cust.airCount} AIR</span>}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end space-x-1.5">
                              <button
                                onClick={() => setExpandedCustomer(isExpanded ? null : cust.customerName)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center space-x-1 cursor-pointer ${
                                  isExpanded ? 'bg-teal-700 text-white shadow-xs' : 'bg-slate-100 hover:bg-teal-100 text-slate-800 hover:text-teal-900'
                                }`}
                              >
                                <span>Rincian Bulanan</span>
                                {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                              </button>

                              <button
                                onClick={() => onFilterByStatus({ customer: cust.customerName })}
                                className="px-2 py-1 bg-teal-50 hover:bg-teal-600 hover:text-white text-teal-800 rounded-lg text-xs font-semibold transition cursor-pointer"
                                title="Buka daftar shipment customer ini"
                              >
                                Filter Job
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Expanded Sub-table for Customer Monthly Breakdown */}
                        {isExpanded && (
                          <tr className="bg-slate-50/90 border-b-2 border-teal-200">
                            <td colSpan={9} className="p-4 px-6">
                              <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm space-y-2">
                                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                                  <h5 className="text-xs font-bold text-slate-900 flex items-center space-x-2">
                                    <Calendar className="w-4 h-4 text-teal-600" />
                                    <span>Breakdown Per Bulan untuk Customer: <strong className="text-teal-700">{cust.customerName}</strong></span>
                                  </h5>
                                  <span className="text-[11px] text-slate-500 font-medium">Total {monthsCount} Periode Bulan Terdaftar</span>
                                </div>

                                <table className="w-full text-left border-collapse text-[11px]">
                                  <thead>
                                    <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
                                      <th className="py-2 px-3">PERIODE BULAN</th>
                                      <th className="py-2 px-3 text-center">SHIPMENT (MJOB)</th>
                                      <th className="py-2 px-3 text-center">CONTAINER (20' / 40')</th>
                                      <th className="py-2 px-3 text-center">TOTAL BOX / TEU</th>
                                      <th className="py-2 px-3 text-center">LCL (CBM)</th>
                                      <th className="py-2 px-3 text-center">AIR (KGS)</th>
                                      <th className="py-2 px-3 text-center">CSO HANDLED</th>
                                      <th className="py-2 px-3 text-right">AKSI</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 bg-white">
                                    {Object.keys(cust.monthlyMap).map(k => cust.monthlyMap[k]).sort((a, b) => a.monthKey.localeCompare(b.monthKey)).map(m => (
                                      <tr key={m.monthKey} className="hover:bg-teal-50/40 transition">
                                        <td className="py-2 px-3 font-bold text-slate-800">{m.label}</td>
                                        <td className="py-2 px-3 text-center font-black text-teal-700">{m.shipments} Job</td>
                                        <td className="py-2 px-3 text-center text-slate-700">20': {m.c20} | 40': {m.c40}</td>
                                        <td className="py-2 px-3 text-center font-bold text-emerald-800">{m.totalBox} Box ({m.totalTeus} TEU)</td>
                                        <td className="py-2 px-3 text-center font-semibold text-teal-800">{m.lclCbm > 0 ? `${m.lclCbm.toFixed(2)} m³` : '-'}</td>
                                        <td className="py-2 px-3 text-center font-semibold text-sky-800">{m.airKgs > 0 ? `${m.airKgs.toFixed(1)} Kg` : '-'}</td>
                                        <td className="py-2 px-3 text-center">
                                          <div className="flex flex-wrap justify-center gap-1">
                                            {Array.from(m.csos).map(c => (
                                              <span key={c} className="px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-800 font-bold text-[9px] border border-indigo-100">
                                                CSO {c}
                                              </span>
                                            ))}
                                          </div>
                                        </td>
                                        <td className="py-2 px-3 text-right">
                                          <button
                                            onClick={() => onFilterByStatus({ customer: cust.customerName, yearAta: m.monthKey.split('-')[0] })}
                                            className="px-2 py-0.5 bg-teal-100 hover:bg-teal-600 hover:text-white text-teal-900 rounded text-[10px] font-bold transition cursor-pointer"
                                          >
                                            Lihat Job Bulan Ini
                                          </button>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: CSO Workload & Handled Documents Report */}
      {activeTab === 'CSO' && (
        <div className="p-5 space-y-6">
          {/* Search CSO Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari CSO (contoh: ELSA, LINA)..."
                value={csoSearch}
                onChange={(e) => setCsoSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-white text-xs border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 font-medium"
              />
            </div>
            <div className="text-xs text-slate-500 font-medium">
              Menampilkan <span className="font-bold text-slate-900">{csoData.length} CSO</span> penanggung jawab dokumen
            </div>
          </div>

          {/* CSO Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {csoData.map((cso) => {
              const compPercent = cso.totalShipments > 0 ? ((cso.completedCount / cso.totalShipments) * 100).toFixed(0) : '0';
              return (
                <div key={cso.csoName} className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-xs hover:shadow-md transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2.5">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center font-black text-sm shadow-xs">
                          {cso.csoName.substring(0, 2)}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">CSO {cso.csoName}</h4>
                          <span className="text-[11px] text-slate-500 block">Handling {cso.customers.size} Customer</span>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 bg-indigo-50 text-indigo-800 font-extrabold text-xs rounded-lg border border-indigo-100">
                        {cso.totalShipments} MJOB
                      </span>
                    </div>

                    {/* Container & Volume Stats */}
                    <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-center mb-3">
                      <div>
                        <span className="text-[10px] text-slate-500 font-medium block">Box 20' / 40'</span>
                        <span className="font-bold text-slate-800 text-xs">{cso.c20} / {cso.c40}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-teal-600 font-medium block">LCL (CBM)</span>
                        <span className="font-bold text-teal-800 text-xs">{cso.lclCbm > 0 ? `${cso.lclCbm.toFixed(1)}` : '-'}</span>
                      </div>
                      <div className="bg-emerald-50 rounded p-0.5 border border-emerald-100">
                        <span className="text-[10px] text-emerald-700 font-bold block">Total Box</span>
                        <span className="font-black text-emerald-800 text-xs">{cso.totalBox} Box</span>
                      </div>
                    </div>

                    {/* Transport Mode & Details */}
                    <div className="space-y-1.5 text-xs text-slate-600 mb-3">
                      <div className="flex justify-between items-center p-1.5 rounded bg-slate-50">
                        <span className="text-[11px]">Total Volume TEU:</span>
                        <span className="font-bold text-slate-900">{cso.totalTeus} TEU</span>
                      </div>

                      <div className="flex justify-between items-center p-1.5 rounded bg-slate-50">
                        <span className="text-[11px]">Mode (FCL / LCL / AIR):</span>
                        <span className="font-semibold text-slate-800">
                          {cso.fclCount} FCL | {cso.lclCount} LCL | {cso.airCount} AIR
                        </span>
                      </div>

                      <div className="flex justify-between items-center p-1.5 rounded bg-slate-50">
                        <span className="text-[11px]">DO Pending / Ready:</span>
                        <span className="font-semibold text-slate-800">
                          <span className="text-amber-700 font-bold">{cso.pendingDoCount} Pending</span> / {(cso.totalShipments - cso.pendingDoCount)} Ready
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center space-x-1 text-[11px]">
                      <span className="text-slate-500">Selesai:</span>
                      <span className="font-bold text-emerald-700">{cso.completedCount} Job ({compPercent}%)</span>
                    </div>

                    <button
                      onClick={() => onFilterByStatus({ cso: cso.csoName })}
                      className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-800 font-semibold text-xs rounded-lg transition cursor-pointer flex items-center space-x-1"
                    >
                      <span>Filter CSO</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Detailed CSO Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 mt-4">
            <div className="p-3 bg-slate-900 text-white font-bold text-xs flex items-center justify-between">
              <span>TABEL REKAPITULASI DOKUMEN & CONTAINER PER CSO</span>
              <span className="text-slate-400 font-normal">Total {csoData.length} CSO Penanggung Jawab</span>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-800 text-slate-200 font-semibold border-b border-slate-700">
                  <th className="py-3 px-4">NAMA CSO</th>
                  <th className="py-3 px-4 text-center">CUSTOMER</th>
                  <th className="py-3 px-4 text-center">TOTAL DOKUMEN (MJOB)</th>
                  <th className="py-3 px-4 text-center">CONTAINER (20' / 40')</th>
                  <th className="py-3 px-4 text-center">TOTAL BOX / TEU</th>
                  <th className="py-3 px-4 text-center">LCL (CBM)</th>
                  <th className="py-3 px-4 text-center">AIR (KGS)</th>
                  <th className="py-3 px-4 text-center">JOB COMPLETED</th>
                  <th className="py-3 px-4 text-right">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 bg-white">
                {csoData.map((cso) => {
                  const compPercent = cso.totalShipments > 0 ? ((cso.completedCount / cso.totalShipments) * 100).toFixed(0) : '0';
                  return (
                    <tr key={cso.csoName} className="hover:bg-indigo-50/30 transition">
                      <td className="py-3 px-4 font-bold text-slate-900 flex items-center space-x-2">
                        <UserCheck className="w-4 h-4 text-indigo-600" />
                        <span>CSO {cso.csoName}</span>
                      </td>

                      <td className="py-3 px-4 text-center font-semibold text-slate-800">
                        {cso.customers.size} Customer
                      </td>

                      <td className="py-3 px-4 text-center font-extrabold text-indigo-700 text-sm">
                        {cso.totalShipments} Job
                      </td>

                      <td className="py-3 px-4 text-center font-semibold text-slate-800">
                        20': {cso.c20} | 40': {cso.c40}
                      </td>

                      <td className="py-3 px-4 text-center font-bold text-emerald-700">
                        {cso.totalBox} Box ({cso.totalTeus} TEU)
                      </td>

                      <td className="py-3 px-4 text-center font-semibold text-teal-800">
                        {cso.lclCbm > 0 ? `${cso.lclCbm.toFixed(2)} m³` : '-'}
                      </td>

                      <td className="py-3 px-4 text-center font-semibold text-sky-800">
                        {cso.airKgs > 0 ? `${cso.airKgs.toFixed(1)} Kg` : '-'}
                      </td>

                      <td className="py-3 px-4 text-center font-semibold">
                        <span className="text-emerald-700 font-bold">{cso.completedCount}</span> / {cso.totalShipments} ({compPercent}%)
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => onFilterByStatus({ cso: cso.csoName })}
                          className="px-2.5 py-1 bg-indigo-100 hover:bg-indigo-600 hover:text-white text-indigo-900 rounded-lg text-xs font-semibold transition cursor-pointer"
                        >
                          Tampilkan Job
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Monthly CSO Matrix */}
      {activeTab === 'MATRIX' && (
        <div className="p-5 space-y-4">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 flex items-center justify-between">
            <span className="font-semibold text-slate-800">
              Matriks Distribusi Dokumen MJOB & Box Container yang dihandle oleh CSO per Periode Bulan
            </span>
            <span className="text-slate-400">Format Cell: [Jumlah MJOB | Total Container Box]</span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 text-slate-200 font-semibold border-b border-slate-800">
                  <th className="py-3.5 px-4 sticky left-0 bg-slate-900 z-10 border-r border-slate-800">NAMA CSO</th>
                  {monthlyData.map(m => (
                    <th key={m.monthKey} className="py-3.5 px-3 text-center min-w-[110px] border-r border-slate-800">
                      {m.label}
                    </th>
                  ))}
                  <th className="py-3.5 px-4 text-center bg-slate-800">TOTAL AKUMULASI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 bg-white">
                {csoData.map(cso => (
                  <tr key={cso.csoName} className="hover:bg-blue-50/30 transition">
                    <td className="py-3.5 px-4 font-bold text-slate-900 sticky left-0 bg-white z-10 border-r border-slate-200 shadow-2xs">
                      CSO {cso.csoName}
                    </td>

                    {monthlyData.map(m => {
                      const stats = cso.monthlyMap[m.monthKey];
                      return (
                        <td key={m.monthKey} className="py-3.5 px-3 text-center border-r border-slate-100 font-mono text-[11px]">
                          {stats && stats.shipments > 0 ? (
                            <div className="inline-block p-1 px-2 rounded-lg bg-indigo-50 text-indigo-900 font-bold border border-indigo-100">
                              <span>{stats.shipments} Job</span>
                              <span className="text-[10px] text-emerald-700 block font-semibold">{stats.boxes} Box</span>
                            </div>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                      );
                    })}

                    <td className="py-3.5 px-4 text-center font-extrabold text-blue-800 bg-blue-50/50">
                      <div>{cso.totalShipments} Job</div>
                      <div className="text-[10px] text-emerald-700 font-semibold">{cso.totalBox} Box</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
