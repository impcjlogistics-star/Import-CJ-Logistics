import React from 'react';
import { 
  BarChart3, 
  Table, 
  PlusCircle, 
  FileSpreadsheet, 
  Ship, 
  Search,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  PackageCheck,
  Box,
  Layers,
  Plane,
  FileText
} from 'lucide-react';
import { ViewMode, FilterState, Shipment } from '../types';

interface HeaderProps {
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
  onNewShipmentClick: () => void;
  onOpenGoogleSheets: () => void;
  shipments: Shipment[];
  onResetData: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onViewChange,
  filters,
  onFilterChange,
  onNewShipmentClick,
  onOpenGoogleSheets,
  shipments,
  onResetData
}) => {
  const totalCount = shipments.length;
  const completedCount = shipments.filter(s => s.statusShipment === 'COMPLETE' || s.statusInvoice === 'COMPLETED').length;
  const waitingPiCount = shipments.filter(s => s.statusInvoice?.toUpperCase().includes('WAITING SUBMIT PI')).length;
  const onVesselCount = shipments.filter(s => s.statusArrival === 'ON VESSEL').length;
  const totalContainerCount = shipments.reduce((acc, s) => acc + (Number(s.c20) || 0) + (Number(s.c40) || 0), 0);

  const totalLclCbm = shipments.reduce((acc, s) => {
    const val = parseFloat(String(s.cbm || '0').replace(/\s/g, '').replace(',', '.')) || 0;
    return acc + val;
  }, 0);

  const totalAirKgs = shipments.reduce((acc, s) => {
    const val = parseFloat(String(s.kgs || '0').replace(/\s/g, '').replace(',', '.')) || 0;
    return acc + val;
  }, 0);

  const waitingDoCount = shipments.filter(s => {
    const st = (s.statusDo || '').toUpperCase();
    return st.includes('WAITING') || (st !== 'DO READY');
  }).length;

  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30 shadow-md">
      {/* Top Brand Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-br from-blue-600 via-indigo-600 to-sky-600 text-white p-2 rounded-xl shadow-lg shadow-blue-500/25 flex items-center justify-center space-x-1.5 border border-blue-400/30">
              <Plane className="w-5 h-5 text-sky-200 transform -rotate-12" />
              <Ship className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-bold tracking-tight text-white">Monitoring Import Shipment</h1>
                <span className="bg-blue-500/20 text-blue-300 text-xs px-2.5 py-0.5 rounded-full font-medium border border-blue-500/30">
                  Import Tracking v2.0
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Monitoring & Input Data System (FCL, LCL & AIR)
              </p>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
            <div className="bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/60 flex items-center space-x-2">
              <PackageCheck className="w-4 h-4 text-blue-400" />
              <div>
                <span className="text-slate-400 block text-[10px]">TOTAL SHIPMENT</span>
                <span className="font-bold text-white text-sm">{totalCount}</span>
              </div>
            </div>

            <div className="bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/60 flex items-center space-x-2">
              <Box className="w-4 h-4 text-indigo-400" />
              <div>
                <span className="text-slate-400 block text-[10px]">TOTAL CONTAINER</span>
                <span className="font-bold text-indigo-300 text-sm">{totalContainerCount} <span className="text-[10px] font-normal text-slate-400">Box</span></span>
              </div>
            </div>

            <div className="bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/60 flex items-center space-x-2">
              <Layers className="w-4 h-4 text-teal-400" />
              <div>
                <span className="text-slate-400 block text-[10px]">TOTAL CBM (LCL)</span>
                <span className="font-bold text-teal-300 text-sm">{totalLclCbm.toLocaleString('id-ID', { maximumFractionDigits: 2 })} <span className="text-[10px] font-normal text-slate-400">m³</span></span>
              </div>
            </div>

            <div className="bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/60 flex items-center space-x-2">
              <Plane className="w-4 h-4 text-sky-400" />
              <div>
                <span className="text-slate-400 block text-[10px]">TOTAL KGS (AIR)</span>
                <span className="font-bold text-sky-300 text-sm">{totalAirKgs.toLocaleString('id-ID', { maximumFractionDigits: 1 })} <span className="text-[10px] font-normal text-slate-400">Kg</span></span>
              </div>
            </div>

            <div className="bg-amber-950/40 px-3 py-1.5 rounded-lg border border-amber-500/30 flex items-center space-x-2">
              <FileText className="w-4 h-4 text-amber-400" />
              <div>
                <span className="text-amber-300/80 block text-[10px]">WAITING DO</span>
                <span className="font-bold text-amber-300 text-sm">{waitingDoCount} <span className="text-[10px] font-normal text-amber-400/80">Job</span></span>
              </div>
            </div>

            <div className="bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/60 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <div>
                <span className="text-slate-400 block text-[10px]">COMPLETE</span>
                <span className="font-bold text-emerald-400 text-sm">{completedCount}</span>
              </div>
            </div>

            <div className="bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/60 flex items-center space-x-2">
              <Clock className="w-4 h-4 text-amber-400" />
              <div>
                <span className="text-slate-400 block text-[10px]">WAITING PI</span>
                <span className="font-bold text-amber-400 text-sm">{waitingPiCount}</span>
              </div>
            </div>

            <div className="bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/60 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-cyan-400" />
              <div>
                <span className="text-slate-400 block text-[10px]">ON VESSEL</span>
                <span className="font-bold text-cyan-400 text-sm">{onVesselCount}</span>
              </div>
            </div>

            <button
              onClick={onResetData}
              title="Reset ke data awal"
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition border border-slate-700"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation & Controls */}
        <div className="mt-4 pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Tabs */}
          <nav className="flex items-center space-x-1 bg-slate-800/90 p-1 rounded-xl border border-slate-700/70 overflow-x-auto">
            <button
              id="tab-dashboard"
              onClick={() => onViewChange('dashboard')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap ${
                currentView === 'dashboard'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Dasbor Monitoring</span>
            </button>

            <button
              id="tab-table"
              onClick={() => onViewChange('table')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap ${
                currentView === 'table'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Table className="w-4 h-4" />
              <span>Daftar Data Shipment ({shipments.length})</span>
            </button>

            <button
              id="tab-import-export"
              onClick={() => onViewChange('import-export')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap ${
                currentView === 'import-export'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Import / Export CSV</span>
            </button>

            <button
              id="tab-google-sheets"
              onClick={onOpenGoogleSheets}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap bg-emerald-600/90 hover:bg-emerald-500 text-white shadow-sm border border-emerald-400/30 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
              <span>Google Sheets</span>
            </button>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center space-x-2">
            {/* Global Search Box */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
                placeholder="Cari MJOB, Customer, MBL..."
                className="w-full bg-slate-800 border border-slate-700 text-xs text-slate-100 rounded-lg pl-9 pr-3 py-1.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 placeholder-slate-400"
              />
            </div>

            <button
              id="btn-add-shipment"
              onClick={onNewShipmentClick}
              className="flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg transition shadow-md shadow-emerald-900/30 whitespace-nowrap cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Input Data Baru</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
