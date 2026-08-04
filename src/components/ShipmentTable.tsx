import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Eye, 
  Edit3, 
  Trash2, 
  Copy, 
  FileSpreadsheet, 
  ChevronLeft, 
  ChevronRight, 
  ArrowUpDown,
  Ship,
  Plane,
  Box,
  CheckCircle,
  Clock,
  AlertTriangle,
  X
} from 'lucide-react';
import { Shipment, FilterState } from '../types';
import { parseDateStringToMs } from '../utils/dateUtils';

interface ShipmentTableProps {
  shipments: Shipment[];
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
  onSelectShipment: (shipment: Shipment) => void;
  onEditShipment: (shipment: Shipment) => void;
  onDeleteShipment: (id: string) => void;
  onDuplicateShipment: (shipment: Shipment) => void;
  onExportCSV: () => void;
}

export const ShipmentTable: React.FC<ShipmentTableProps> = ({
  shipments,
  filters,
  onFilterChange,
  onSelectShipment,
  onEditShipment,
  onDeleteShipment,
  onDuplicateShipment,
  onExportCSV
}) => {
  // Sorting state
  const [sortField, setSortField] = useState<keyof Shipment>('mjob');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // Extract unique filter options
  const uniqueCustomers = useMemo(() => {
    return Array.from(new Set(shipments.map(s => s.customer).filter(Boolean))).sort();
  }, [shipments]);

  const uniqueCsos = useMemo(() => {
    return Array.from(new Set(shipments.map(s => s.cso).filter(Boolean))).sort();
  }, [shipments]);

  const uniqueInvoiceStatuses = useMemo(() => {
    return Array.from(new Set(shipments.map(s => s.statusInvoice).filter(Boolean))).sort();
  }, [shipments]);

  const uniqueDoStatuses = useMemo(() => {
    return Array.from(new Set(shipments.map(s => s.statusDo).filter(Boolean))).sort();
  }, [shipments]);

  const uniqueEorStatuses = useMemo(() => {
    return Array.from(new Set(shipments.map(s => s.statusEor).filter(Boolean))).sort();
  }, [shipments]);

  const uniqueDeliveryStatuses = useMemo(() => {
    return Array.from(new Set(shipments.map(s => s.statusDelivery).filter(Boolean))).sort();
  }, [shipments]);

  const uniqueYears = useMemo(() => {
    return Array.from(new Set(shipments.map(s => s.yearAta).filter(Boolean))).sort();
  }, [shipments]);

  // Filter logic
  const filteredShipments = useMemo(() => {
    return shipments.filter(s => {
      // Search
      if (filters.search) {
        const query = filters.search.toLowerCase();
        const matchesQuery = 
          s.mjob?.toLowerCase().includes(query) ||
          s.customer?.toLowerCase().includes(query) ||
          s.containerNo?.toLowerCase().includes(query) ||
          s.mblMawb?.toLowerCase().includes(query) ||
          s.hblHawb?.toLowerCase().includes(query) ||
          s.liner?.toLowerCase().includes(query) ||
          s.pibAju?.toLowerCase().includes(query) ||
          s.depoContainerWarehouse?.toLowerCase().includes(query);

        if (!matchesQuery) return false;
      }

      if (filters.customer && s.customer !== filters.customer) return false;
      if (filters.cso && s.cso !== filters.cso) return false;
      if (filters.mode && s.mode !== filters.mode) return false;
      if (filters.statusInvoice && s.statusInvoice !== filters.statusInvoice) return false;
      if (filters.statusArrival && s.statusArrival !== filters.statusArrival) return false;
      if (filters.statusDo) {
        const sDo = (s.statusDo || '').toUpperCase();
        const fDo = filters.statusDo.toUpperCase();
        if (fDo === 'WAITING DO' || fDo === 'PENDING DO' || fDo === 'BELUM READY') {
          if (sDo === 'DO READY') return false;
        } else if (sDo !== fDo) {
          return false;
        }
      }
      if (filters.statusEor) {
        const sEor = (s.statusEor || '').toUpperCase();
        const fEor = filters.statusEor.toUpperCase();
        if (fEor === 'WAITING EOR') {
          if (!sEor.includes('WAITING')) return false;
        } else if (sEor !== fEor) {
          return false;
        }
      }
      if (filters.statusDelivery) {
        const sDel = (s.statusDelivery || '').toUpperCase();
        const fDel = filters.statusDelivery.toUpperCase();
        if (fDel === 'WAITING DELIVERY') {
          if (!sDel.includes('WAITING')) return false;
        } else if (sDel !== fDel) {
          return false;
        }
      }
      if (filters.yearAta && s.yearAta !== filters.yearAta) return false;

      return true;
    });
  }, [shipments, filters]);

  // Sort logic
  const sortedShipments = useMemo(() => {
    const isDateField = ['eta', 'etd', 'doReady', 'doExpired', 'deliveryDate', 'pibCreated', 'pibRespon', 'eorDate'].includes(sortField);

    return [...filteredShipments].sort((a, b) => {
      if (isDateField) {
        const timeA = parseDateStringToMs(a[sortField] as string);
        const timeB = parseDateStringToMs(b[sortField] as string);
        if (timeA === timeB) return 0;
        return sortOrder === 'asc' ? timeA - timeB : timeB - timeA;
      }

      let valA = a[sortField] || '';
      let valB = b[sortField] || '';

      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredShipments, sortField, sortOrder]);

  // Pagination logic
  const totalPages = Math.ceil(sortedShipments.length / pageSize) || 1;
  const paginatedShipments = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedShipments.slice(start, start + pageSize);
  }, [sortedShipments, currentPage, pageSize]);

  const handleSort = (field: keyof Shipment) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const clearFilters = () => {
    onFilterChange({
      search: '',
      customer: '',
      cso: '',
      mode: '',
      statusShipment: '',
      statusInvoice: '',
      statusArrival: '',
      statusDo: '',
      statusEor: '',
      statusDelivery: '',
      yearAta: ''
    });
    setCurrentPage(1);
  };

  const hasActiveFilters = Boolean(
    filters.search || filters.customer || filters.cso || filters.mode || 
    filters.statusInvoice || filters.statusArrival || filters.statusDo || 
    filters.statusEor || filters.statusDelivery || filters.yearAta
  );

  return (
    <div className="space-y-4 pb-12">
      {/* Filter Controls Card */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex items-center space-x-2 text-slate-800 font-bold text-sm">
            <Filter className="w-4 h-4 text-blue-600" />
            <span>Filter Data Shipment</span>
            {hasActiveFilters && (
              <span className="bg-blue-100 text-blue-800 text-[10px] px-2 py-0.5 rounded-full font-bold">
                Filter Aktif
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-xs text-rose-600 hover:text-rose-700 font-medium flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 transition"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset Filter</span>
              </button>
            )}

            <button
              onClick={onExportCSV}
              className="flex items-center space-x-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-white font-medium px-3 py-1.5 rounded-lg transition"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Dropdown Filters Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-2.5 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Customer</label>
            <select
              value={filters.customer}
              onChange={(e) => {
                onFilterChange({ ...filters, customer: e.target.value });
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
            >
              <option value="">Semua Customer</option>
              {uniqueCustomers.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">CSO Officer</label>
            <select
              value={filters.cso}
              onChange={(e) => {
                onFilterChange({ ...filters, cso: e.target.value });
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
            >
              <option value="">Semua CSO</option>
              {uniqueCsos.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Mode Transport</label>
            <select
              value={filters.mode}
              onChange={(e) => {
                onFilterChange({ ...filters, mode: e.target.value });
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
            >
              <option value="">Semua Mode</option>
              <option value="FCL">FCL (Full Container)</option>
              <option value="LCL">LCL (Less Container)</option>
              <option value="AIR">AIR (Airfreight)</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Status Arrival</label>
            <select
              value={filters.statusArrival}
              onChange={(e) => {
                onFilterChange({ ...filters, statusArrival: e.target.value });
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
            >
              <option value="">Semua Arrival</option>
              <option value="AT PORT">AT PORT</option>
              <option value="ON VESSEL">ON VESSEL</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Status Invoice</label>
            <select
              value={filters.statusInvoice}
              onChange={(e) => {
                onFilterChange({ ...filters, statusInvoice: e.target.value });
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
            >
              <option value="">Semua Status Invoice</option>
              {uniqueInvoiceStatuses.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Status DO</label>
            <select
              value={filters.statusDo}
              onChange={(e) => {
                onFilterChange({ ...filters, statusDo: e.target.value });
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
            >
              <option value="">Semua Status DO</option>
              <option value="WAITING DO">WAITING DO (Belum Ready)</option>
              <option value="DO READY">DO READY</option>
              {uniqueDoStatuses.filter(s => s !== 'WAITING DO' && s !== 'DO READY').map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Status EOR</label>
            <select
              value={filters.statusEor || ''}
              onChange={(e) => {
                onFilterChange({ ...filters, statusEor: e.target.value });
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
            >
              <option value="">Semua Status EOR</option>
              <option value="WAITING EOR">WAITING EOR</option>
              <option value="EOR DONE">EOR DONE</option>
              {uniqueEorStatuses.filter(s => s !== 'WAITING EOR' && s !== 'EOR DONE').map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Status Delivery</label>
            <select
              value={filters.statusDelivery || ''}
              onChange={(e) => {
                onFilterChange({ ...filters, statusDelivery: e.target.value });
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
            >
              <option value="">Semua Delivery</option>
              <option value="WAITING DELIVERY">WAITING DELIVERY</option>
              <option value="DELIVERED">DELIVERED</option>
              {uniqueDeliveryStatuses.filter(s => s !== 'WAITING DELIVERY' && s !== 'DELIVERED').map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Tahun ATA</label>
            <select
              value={filters.yearAta}
              onChange={(e) => {
                onFilterChange({ ...filters, yearAta: e.target.value });
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 text-xs rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
            >
              <option value="">Semua Tahun</option>
              {uniqueYears.map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-slate-300 font-semibold border-b border-slate-800">
                <th className="py-3 px-3.5 cursor-pointer hover:text-white" onClick={() => handleSort('mjob')}>
                  <div className="flex items-center space-x-1">
                    <span>MJOB / NO. BC</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-3.5 cursor-pointer hover:text-white" onClick={() => handleSort('customer')}>
                  <div className="flex items-center space-x-1">
                    <span>CUSTOMER / CSO</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-3.5">MODE & MBL/HBL</th>
                <th className="py-3 px-3.5">LINER & CONTAINER</th>
                <th className="py-3 px-3.5 cursor-pointer hover:text-white" onClick={() => handleSort('eta')}>
                  <div className="flex items-center space-x-1">
                    <span>ETD / ETA</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-3.5">DOKUMEN & CUSTOMS</th>
                <th className="py-3 px-3.5">DELIVERY & EOR</th>
                <th className="py-3 px-3.5">STATUS INVOICE</th>
                <th className="py-3 px-3.5 text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {paginatedShipments.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <p className="text-sm font-medium">Tidak ada shipment yang sesuai dengan filter.</p>
                    <button onClick={clearFilters} className="mt-2 text-xs text-blue-600 hover:underline">
                      Bersihkan filter
                    </button>
                  </td>
                </tr>
              ) : (
                paginatedShipments.map((s) => (
                  <tr key={s.id} className="hover:bg-blue-50/40 transition">
                    {/* MJOB */}
                    <td className="py-3 px-3.5 font-mono">
                      <button 
                        onClick={() => onSelectShipment(s)}
                        className="font-bold text-blue-700 hover:underline text-left block"
                      >
                        {s.mjob}
                      </button>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        AJU: {s.pibAju || '-'} | {s.typeBc || 'BC 2.0'}
                      </span>
                    </td>

                    {/* Customer & CSO */}
                    <td className="py-3 px-3.5">
                      <div className="font-semibold text-slate-900 truncate max-w-[180px]" title={s.customer}>
                        {s.customer}
                      </div>
                      <span className="text-[10px] text-slate-400">CSO: {s.cso || '-'}</span>
                    </td>

                    {/* Mode & MBL/HBL */}
                    <td className="py-3 px-3.5">
                      <div className="flex items-center space-x-1.5 mb-0.5">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                          s.mode === 'FCL' ? 'bg-blue-100 text-blue-800' :
                          s.mode === 'LCL' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {s.mode}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          20': {s.c20} | 40': {s.c40}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 truncate max-w-[150px] font-mono" title={s.mblMawb}>
                        MBL: {s.mblMawb || '-'}
                      </div>
                    </td>

                    {/* Liner & Container */}
                    <td className="py-3 px-3.5">
                      <div className="font-medium text-slate-800 truncate max-w-[150px]" title={s.liner}>
                        {s.liner || '-'}
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono truncate max-w-[160px] block" title={s.containerNo}>
                        {s.containerNo || 'No Container'}
                      </span>
                    </td>

                    {/* ETD / ETA */}
                    <td className="py-3 px-3.5 font-mono text-[11px]">
                      <div className="text-slate-500">ETD: {s.etd || '-'}</div>
                      <div className="font-semibold text-slate-900">ETA: {s.eta || '-'}</div>
                    </td>

                    {/* Dokumen & Customs */}
                    <td className="py-3 px-3.5">
                      <div className="flex items-center space-x-1 mb-0.5">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                          s.statusDo === 'DO READY' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {s.statusDo || 'DO Check'}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500">
                         Customs: {s.pibRespon || s.statusSppb || '-'}
                      </div>
                    </td>

                    {/* Delivery & EOR */}
                    <td className="py-3 px-3.5">
                      <div className="font-medium text-slate-800">
                        {s.deliveryDate ? `Kirim: ${s.deliveryDate}` : (s.statusDelivery || '-')}
                      </div>
                      <span className="text-[10px] text-slate-400">
                        EOR: {s.eorDate || s.statusEor || '-'}
                      </span>
                    </td>

                    {/* Status Invoice */}
                    <td className="py-3 px-3.5">
                      <span className={`inline-block px-2 py-1 rounded-md text-[10px] font-bold ${
                        s.statusInvoice?.includes('COMPLETED') ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' :
                        s.statusInvoice?.includes('WAITING SUBMIT PI') ? 'bg-amber-100 text-amber-900 border border-amber-300' :
                        s.statusInvoice?.includes('READY SUBMIT TO BILLING') ? 'bg-purple-100 text-purple-800 border border-purple-300' :
                        s.statusInvoice?.includes('WAITING INVOICE') ? 'bg-slate-100 text-slate-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {s.statusInvoice}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={() => onSelectShipment(s)}
                          title="Lihat Detail Timeline"
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onEditShipment(s)}
                          title="Edit Data"
                          className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDuplicateShipment(s)}
                          title="Duplikat Data"
                          className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Yakin hapus shipment ${s.mjob}?`)) {
                              onDeleteShipment(s.id);
                            }
                          }}
                          title="Hapus Job"
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center space-x-2">
            <span>Tampilkan</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-300 rounded px-2 py-1 focus:outline-none"
            >
              <option value={15}>15 baris</option>
              <option value={30}>30 baris</option>
              <option value={50}>50 baris</option>
              <option value={100}>100 baris</option>
            </select>
            <span>dari <strong>{sortedShipments.length}</strong> total data</span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="p-1.5 bg-white border border-slate-300 rounded hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-medium">
              Halaman {currentPage} dari {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1.5 bg-white border border-slate-300 rounded hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
