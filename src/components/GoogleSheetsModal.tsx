import React, { useState, useEffect } from 'react';
import { 
  X, 
  FileSpreadsheet, 
  Upload, 
  Download, 
  RefreshCw, 
  ExternalLink, 
  LogOut, 
  CheckCircle2, 
  AlertCircle,
  Plus,
  Search,
  Lock
} from 'lucide-react';
import { User } from 'firebase/auth';
import { googleSignIn, initAuth, logoutGoogle, getAccessToken } from '../services/googleAuth';
import { 
  createGoogleSpreadsheet, 
  readGoogleSpreadsheet, 
  listUserSpreadsheets, 
  extractSpreadsheetId 
} from '../services/googleSheets';
import { Shipment } from '../types';

interface GoogleSheetsModalProps {
  shipments: Shipment[];
  onImportShipments: (newShipments: Shipment[], mode: 'append' | 'replace') => void;
  onClose: () => void;
}

export const GoogleSheetsModal: React.FC<GoogleSheetsModalProps> = ({
  shipments,
  onImportShipments,
  onClose,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // Tab state: 'export' | 'import' | 'my-sheets'
  const [activeTab, setActiveTab] = useState<'export' | 'import' | 'my-sheets'>('export');

  // Export states
  const [exportTitle, setExportTitle] = useState<string>(
    `Data Shipment Import - ${new Date().toLocaleDateString('id-ID')}`
  );
  const [lastExportedUrl, setLastExportedUrl] = useState<string | null>(null);

  // Import states
  const [spreadsheetInput, setSpreadsheetInput] = useState<string>('');
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [previewData, setPreviewData] = useState<Shipment[]>([]);

  // My Sheets state
  const [userSheets, setUserSheets] = useState<{ id: string; name: string; modifiedTime: string; webViewLink: string }[]>([]);
  const [loadingSheets, setLoadingSheets] = useState<boolean>(false);

  useEffect(() => {
    const unsubscribe = initAuth(
      (u, tok) => {
        setUser(u);
        setToken(tok);
      },
      () => {
        setUser(null);
        setToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    setIsLoading(true);
    setStatusMsg(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setToken(res.accessToken);
        setStatusMsg({ type: 'success', text: `Berhasil login sebagai ${res.user.displayName || res.user.email}` });
        fetchUserSheets(res.accessToken);
      }
    } catch (err: unknown) {
      console.error(err);
      setStatusMsg({ type: 'error', text: 'Gagal login Google. Silakan coba lagi.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await logoutGoogle();
    setUser(null);
    setToken(null);
    setUserSheets([]);
    setStatusMsg({ type: 'info', text: 'Anda telah keluar dari akun Google.' });
  };

  const fetchUserSheets = async (accessToken?: string) => {
    const tok = accessToken || token || getAccessToken();
    if (!tok) return;
    setLoadingSheets(true);
    try {
      const files = await listUserSpreadsheets(tok);
      setUserSheets(files);
    } catch (err: unknown) {
      console.error(err);
    } finally {
      setLoadingSheets(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchUserSheets(token);
    }
  }, [token]);

  const handleExportToSheets = async () => {
    const tok = token || getAccessToken();
    if (!tok) {
      setStatusMsg({ type: 'error', text: 'Silakan login dengan Google terlebih dahulu.' });
      return;
    }

    if (!exportTitle.trim()) {
      setStatusMsg({ type: 'error', text: 'Judul spreadsheet tidak boleh kosong.' });
      return;
    }

    const confirmed = window.confirm(
      `Buat file Google Spreadsheet baru "${exportTitle}" di Google Drive Anda dengan ${shipments.length} data shipment?`
    );
    if (!confirmed) return;

    setIsLoading(true);
    setStatusMsg({ type: 'info', text: 'Sedang membuat dan mengunggah data ke Google Sheets...' });
    try {
      const res = await createGoogleSpreadsheet(tok, exportTitle, shipments);
      setLastExportedUrl(res.spreadsheetUrl);
      setStatusMsg({
        type: 'success',
        text: `Berhasil mengekspor ${shipments.length} data shipment ke Google Sheets!`,
      });
      fetchUserSheets(tok);
    } catch (err: unknown) {
      console.error(err);
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membuat Google Sheets',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleFetchSpreadsheetPreview = async (idOrUrl?: string) => {
    const tok = token || getAccessToken();
    if (!tok) {
      setStatusMsg({ type: 'error', text: 'Silakan login dengan Google terlebih dahulu.' });
      return;
    }

    const target = idOrUrl || spreadsheetInput;
    const spreadsheetId = extractSpreadsheetId(target);

    if (!spreadsheetId) {
      setStatusMsg({
        type: 'error',
        text: 'URL atau ID Google Spreadsheet tidak valid.',
      });
      return;
    }

    setIsLoading(true);
    setStatusMsg({ type: 'info', text: 'Sedang mengambil data dari Google Sheets...' });
    try {
      const data = await readGoogleSpreadsheet(tok, spreadsheetId);
      if (data.length === 0) {
        setStatusMsg({
          type: 'error',
          text: 'Tidak ada data shipment yang ditemukan pada spreadsheet tersebut.',
        });
        setPreviewData([]);
      } else {
        setPreviewData(data);
        setStatusMsg({
          type: 'success',
          text: `Ditemukan ${data.length} baris shipment dari Google Sheets.`,
        });
      }
    } catch (err: unknown) {
      console.error(err);
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membaca Google Sheets',
      });
      setPreviewData([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyImport = () => {
    if (previewData.length === 0) return;
    onImportShipments(previewData, importMode);
    alert(`Berhasil mengimpor ${previewData.length} shipment dari Google Sheets!`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 p-5 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-md border border-white/20">
              <FileSpreadsheet className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Integrasi Google Sheets</h2>
              <p className="text-xs text-emerald-200/90 mt-0.5">
                Ekspor & impor data shipment secara langsung dengan Google Drive & Google Sheets
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auth Bar */}
        <div className="bg-slate-50 p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          {user ? (
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center space-x-3">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="Avatar" className="w-8 h-8 rounded-full border border-emerald-500" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs">
                    {user.displayName?.[0] || 'U'}
                  </div>
                )}
                <div>
                  <div className="text-xs font-bold text-slate-800">{user.displayName || 'Pengguna Google'}</div>
                  <div className="text-[11px] text-slate-500">{user.email}</div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg transition flex items-center space-x-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-3">
              <div className="text-xs text-slate-600 flex items-center space-x-2">
                <Lock className="w-4 h-4 text-amber-500 flex-shrink-0" />
                <span>Hubungkan akun Google Anda untuk membaca dan membuat spreadsheet di Google Drive</span>
              </div>

              {/* Official GSI Styled Material Button */}
              <button
                onClick={handleLogin}
                disabled={isLoading}
                className="bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs px-4 py-2 border border-slate-300 rounded-xl shadow-xs transition flex items-center space-x-2 cursor-pointer self-start sm:self-auto hover:border-slate-400"
              >
                <svg className="w-4 h-4" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                </svg>
                <span>Sign in with Google</span>
              </button>
            </div>
          )}
        </div>

        {/* Notification Status */}
        {statusMsg && (
          <div
            className={`px-5 py-3 text-xs border-b flex items-center justify-between ${
              statusMsg.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : statusMsg.type === 'error'
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : 'bg-blue-50 text-blue-800 border-blue-200'
            }`}
          >
            <div className="flex items-center space-x-2">
              {statusMsg.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />}
              {statusMsg.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />}
              {statusMsg.type === 'info' && <RefreshCw className="w-4 h-4 text-blue-600 animate-spin flex-shrink-0" />}
              <span>{statusMsg.text}</span>
            </div>
            {lastExportedUrl && statusMsg.type === 'success' && (
              <a
                href={lastExportedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline text-emerald-800 hover:text-emerald-950 flex items-center space-x-1 ml-3"
              >
                <span>Buka Sheet</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-white">
          <button
            onClick={() => setActiveTab('export')}
            className={`flex-1 py-3 px-4 text-xs font-bold border-b-2 transition flex items-center justify-center space-x-2 cursor-pointer ${
              activeTab === 'export'
                ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Ekspor ke Google Sheets</span>
          </button>

          <button
            onClick={() => setActiveTab('import')}
            className={`flex-1 py-3 px-4 text-xs font-bold border-b-2 transition flex items-center justify-center space-x-2 cursor-pointer ${
              activeTab === 'import'
                ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>Impor dari Google Sheets</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('my-sheets');
              if (token) fetchUserSheets(token);
            }}
            className={`flex-1 py-3 px-4 text-xs font-bold border-b-2 transition flex items-center justify-center space-x-2 cursor-pointer ${
              activeTab === 'my-sheets'
                ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Daftar Google Sheets Saya</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 min-h-[320px]">
          {/* TAB 1: EXPORT */}
          {activeTab === 'export' && (
            <div className="space-y-5">
              <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200/80">
                <h3 className="text-xs font-bold text-emerald-900 mb-1">
                  Ekspor Data Shipment ({shipments.length} Records)
                </h3>
                <p className="text-xs text-emerald-700">
                  Sistem akan membuat file Google Spreadsheet baru di Google Drive Anda yang berisi seluruh data shipment aktif.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Judul Google Spreadsheet
                </label>
                <input
                  type="text"
                  value={exportTitle}
                  onChange={(e) => setExportTitle(e.target.value)}
                  placeholder="Misal: Data Shipment Import 2026"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
                <div className="font-bold text-slate-800">Format Kolom Terpenuhi:</div>
                <div className="text-[11px] text-slate-500 leading-relaxed">
                  MJOB, Customer, CSO, Mode, Aju PIB, BC, MBL/MAWB, HBL/HAWB, Liner, ETD, ETA, Terima Pre-Alert, DO Ready, Delivery Realisasi, EOR Date, Status SPPB, Qty Container, CBM, KGS, Invoice, Catatan Memo.
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={handleExportToSheets}
                  disabled={isLoading || !user}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-600/30 transition flex items-center space-x-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isLoading ? 'Mengunggah...' : 'Buat Google Spreadsheet'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: IMPORT */}
          {activeTab === 'import' && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  URL atau Spreadsheet ID Google Sheets
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={spreadsheetInput}
                    onChange={(e) => setSpreadsheetInput(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/1ABC.../edit"
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    onClick={() => handleFetchSpreadsheetPreview()}
                    disabled={isLoading || !user || !spreadsheetInput.trim()}
                    className="bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Ambil Data</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Pastikan akun Google Anda memiliki akses baca ke spreadsheet tersebut.
                </p>
              </div>

              {/* Mode Impor Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Opsi Penggabungan Data
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setImportMode('append')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      importMode === 'append'
                        ? 'border-emerald-600 bg-emerald-50/50 text-emerald-900 font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="text-xs flex items-center space-x-1.5">
                      <Plus className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Tambahkan (Append)</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 font-normal">
                      Gabungkan data baru dengan shipment yang sudah ada
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      importMode === 'replace'
                        ? 'border-rose-600 bg-rose-50/50 text-rose-900 font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="text-xs flex items-center space-x-1.5">
                      <RefreshCw className="w-3.5 h-3.5 text-rose-600" />
                      <span>Timpa Semua (Replace)</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 font-normal">
                      Hapus shipment lama & ganti total dengan dari Google Sheets
                    </div>
                  </button>
                </div>
              </div>

              {/* Preview */}
              {previewData.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                    <span>Pratinjau Impor ({previewData.length} Shipment):</span>
                  </div>
                  <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2 space-y-1.5 text-xs">
                    {previewData.slice(0, 5).map((s, idx) => (
                      <div key={idx} className="bg-white p-2 rounded-lg border border-slate-200/70 flex justify-between">
                        <div>
                          <span className="font-bold text-blue-700">{s.mjob}</span> - <span className="font-semibold text-slate-800">{s.customer}</span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {s.mode} | {s.liner || '-'}
                        </div>
                      </div>
                    ))}
                    {previewData.length > 5 && (
                      <div className="text-[11px] text-center text-slate-500 py-1 font-medium">
                        ...dan {previewData.length - 5} shipment lainnya
                      </div>
                    )}
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={handleApplyImport}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-600/30 transition flex items-center space-x-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Impor {previewData.length} Shipment Sekarang</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MY SHEETS */}
          {activeTab === 'my-sheets' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800">
                  File Spreadsheet di Google Drive Anda
                </h3>
                <button
                  onClick={() => token && fetchUserSheets(token)}
                  className="text-xs text-emerald-700 hover:text-emerald-900 font-semibold flex items-center space-x-1 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingSheets ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              {!user ? (
                <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                  <Lock className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-xs text-slate-600 font-medium">
                    Silakan login dengan Google untuk melihat daftar spreadsheet di Google Drive Anda.
                  </p>
                </div>
              ) : loadingSheets ? (
                <div className="text-center py-10 text-xs text-slate-500">
                  <RefreshCw className="w-6 h-6 animate-spin text-emerald-600 mx-auto mb-2" />
                  Memuat daftar Google Sheets...
                </div>
              ) : userSheets.length === 0 ? (
                <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500">
                  Tidak ada Google Spreadsheet yang ditemukan di Google Drive Anda.
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                  {userSheets.map((sheet) => (
                    <div
                      key={sheet.id}
                      className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between transition group"
                    >
                      <div className="flex items-center space-x-3 overflow-hidden">
                        <FileSpreadsheet className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                        <div className="truncate">
                          <div className="text-xs font-bold text-slate-800 truncate">{sheet.name}</div>
                          <div className="text-[10px] text-slate-400">
                            Diubah: {new Date(sheet.modifiedTime).toLocaleString('id-ID')}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 flex-shrink-0">
                        <button
                          onClick={() => {
                            setSpreadsheetInput(sheet.webViewLink || sheet.id);
                            setActiveTab('import');
                            handleFetchSpreadsheetPreview(sheet.id);
                          }}
                          className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white rounded-lg text-xs font-bold transition cursor-pointer"
                        >
                          Impor Sheet Ini
                        </button>

                        <a
                          href={sheet.webViewLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
                          title="Buka di tab baru"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-100 p-4 border-t border-slate-200 flex items-center justify-between">
          <div className="text-[11px] text-slate-500">
            Terhubung via Google Workspace API & Firebase Auth
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-semibold text-xs rounded-xl transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
