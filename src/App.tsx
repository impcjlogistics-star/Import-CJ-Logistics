import React, { useState, useEffect } from 'react';
import { Shipment, ViewMode, FilterState } from './types';
import { parseInitialShipments } from './data/initialData';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { ShipmentTable } from './components/ShipmentTable';
import { ShipmentForm } from './components/ShipmentForm';
import { ShipmentDetailModal } from './components/ShipmentDetailModal';
import { ImportExportModal } from './components/ImportExportModal';
import { GoogleSheetsModal } from './components/GoogleSheetsModal';

const STORAGE_KEY = 'cjl_shipments_data_v1';

export default function App() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [currentView, setCurrentView] = useState<ViewMode>('dashboard');
  const [isGoogleSheetsOpen, setIsGoogleSheetsOpen] = useState(false);

  const [filters, setFilters] = useState<FilterState>({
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

  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [editingShipment, setEditingShipment] = useState<Shipment | null>(null);
  const [isNewShipmentOpen, setIsNewShipmentOpen] = useState(false);

  // Initialize data
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setShipments(parsed);
          return;
        }
      }
    } catch (e) {
      console.error('Failed to load from local storage', e);
    }

    // Default to initial CSV dataset
    const initial = parseInitialShipments();
    setShipments(initial);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  }, []);

  // Sync to localStorage
  const saveShipmentsToStorage = (updated: Shipment[]) => {
    setShipments(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save to local storage', e);
    }
  };

  const handleSaveShipment = (shipmentToSave: Shipment) => {
    const existsIndex = shipments.findIndex(s => s.id === shipmentToSave.id);
    let updated: Shipment[];

    if (existsIndex >= 0) {
      updated = [...shipments];
      updated[existsIndex] = shipmentToSave;
    } else {
      updated = [shipmentToSave, ...shipments];
    }

    saveShipmentsToStorage(updated);
    setEditingShipment(null);
    setIsNewShipmentOpen(false);
  };

  const handleDeleteShipment = (id: string) => {
    const updated = shipments.filter(s => s.id !== id);
    saveShipmentsToStorage(updated);
    if (selectedShipment?.id === id) setSelectedShipment(null);
  };

  const handleDuplicateShipment = (shipmentToDuplicate: Shipment) => {
    const duplicated: Shipment = {
      ...shipmentToDuplicate,
      id: shipmentToDuplicate.mjob + '_COPY_' + Date.now(),
      mjob: shipmentToDuplicate.mjob + '-COPY'
    };
    const updated = [duplicated, ...shipments];
    saveShipmentsToStorage(updated);
    alert(`Berhasil membuat duplikat job order ${duplicated.mjob}`);
  };

  const handleResetData = () => {
    if (window.confirm('Apakah Anda yakin ingin mengembalikan seluruh data ke data master awal? Data perubahan Anda akan direset.')) {
      const initial = parseInitialShipments();
      saveShipmentsToStorage(initial);
      setFilters({
        search: '',
        customer: '',
        cso: '',
        mode: '',
        statusShipment: '',
        statusInvoice: '',
        statusArrival: '',
        statusDo: '',
        yearAta: ''
      });
    }
  };

  const handleImportShipments = (newItems: Shipment[], mode: 'append' | 'replace') => {
    if (mode === 'replace') {
      saveShipmentsToStorage(newItems);
    } else {
      saveShipmentsToStorage([...newItems, ...shipments]);
    }
  };

  const handleFilterByStatus = (statusFilter: Partial<FilterState>) => {
    setFilters(prev => ({ ...prev, ...statusFilter }));
    setCurrentView('table');
  };

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-900 antialiased flex flex-col selection:bg-blue-600 selection:text-white">
      {/* Top Application Header */}
      <Header
        currentView={currentView}
        onViewChange={setCurrentView}
        filters={filters}
        onFilterChange={setFilters}
        onNewShipmentClick={() => setIsNewShipmentOpen(true)}
        onOpenGoogleSheets={() => setIsGoogleSheetsOpen(true)}
        shipments={shipments}
        onResetData={handleResetData}
      />

      {/* Main View Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {currentView === 'dashboard' && (
          <Dashboard
            shipments={shipments}
            onSelectShipment={(s) => setSelectedShipment(s)}
            onFilterByStatus={handleFilterByStatus}
            onNewShipmentClick={() => setIsNewShipmentOpen(true)}
          />
        )}

        {currentView === 'table' && (
          <ShipmentTable
            shipments={shipments}
            filters={filters}
            onFilterChange={setFilters}
            onSelectShipment={(s) => setSelectedShipment(s)}
            onEditShipment={(s) => setEditingShipment(s)}
            onDeleteShipment={handleDeleteShipment}
            onDuplicateShipment={handleDuplicateShipment}
            onExportCSV={() => setCurrentView('import-export')}
          />
        )}

        {currentView === 'import-export' && (
          <ImportExportModal
            shipments={shipments}
            onImportShipments={handleImportShipments}
            onResetData={handleResetData}
            onClose={() => setCurrentView('table')}
            onOpenGoogleSheets={() => setIsGoogleSheetsOpen(true)}
          />
        )}
      </main>

      {/* Modals & Drawers */}
      {isGoogleSheetsOpen && (
        <GoogleSheetsModal
          shipments={shipments}
          onImportShipments={handleImportShipments}
          onClose={() => setIsGoogleSheetsOpen(false)}
        />
      )}

      {selectedShipment && (
        <ShipmentDetailModal
          shipment={selectedShipment}
          onClose={() => setSelectedShipment(null)}
          onEdit={(s) => {
            setSelectedShipment(null);
            setEditingShipment(s);
          }}
        />
      )}

      {(isNewShipmentOpen || editingShipment) && (
        <ShipmentForm
          initialData={editingShipment}
          onSave={handleSaveShipment}
          onCancel={() => {
            setIsNewShipmentOpen(false);
            setEditingShipment(null);
          }}
        />
      )}
    </div>
  );
}
