import { useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Upload, X } from 'lucide-react';
import apiClient from '../../api/client';

export default function ImportCsvModal({ isOpen, onClose, onImported }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setFile(null);
    setError('');
    setResult(null);
    onClose?.();
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a CSV file.');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const { data } = await apiClient.post('/candidates/import-csv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(data);
      onImported?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to import CSV.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/35 p-4">
      <div className="w-full max-w-xl rounded-xl border border-[#E7E5E4] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E7E5E4] px-5 py-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-[#4F46E5]" />
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Import Candidates CSV
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="rounded-md p-1 text-[#57534E] transition-colors hover:bg-stone-100 hover:text-[#1C1917]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleUpload} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#1C1917]">
                CSV File *
              </label>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  setResult(null);
                }}
                className="w-full rounded-lg border border-[#E7E5E4] bg-[#FAF8F6] px-3 py-2 text-xs text-[#57534E] file:mr-3 file:rounded-md file:border-0 file:bg-[#4F46E5] file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-white hover:file:bg-indigo-700"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-[#E7E5E4] bg-white px-4 py-2 text-xs font-medium text-[#57534E] transition-colors hover:bg-stone-50"
              >
                {result ? 'Done' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={uploading || !file}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Cleaning & Importing...' : 'Upload & Clean CSV'}
              </button>
            </div>
          </form>

          {result && (
            <div className="space-y-3 border-t border-[#E7E5E4] pt-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4F46E5]">
                <CheckCircle2 className="h-4 w-4" />
                Import &amp; Cleaning Summary
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border border-indigo-100 bg-[#EEF2FF] p-3 text-center">
                  <div className="text-lg font-semibold text-[#1C1917]">
                    {result.imported}
                  </div>
                  <div className="text-[11px] font-medium text-[#4F46E5]">
                    Imported
                  </div>
                </div>
                <div className="rounded-lg border border-sky-200 bg-[#E0F2FE] p-3 text-center">
                  <div className="text-lg font-semibold text-[#1C1917]">
                    {result.updated}
                  </div>
                  <div className="text-[11px] font-medium text-[#0369A1]">
                    Updated
                  </div>
                </div>
                <div className="rounded-lg border border-[#E7E5E4] bg-[#FAF8F6] p-3 text-center">
                  <div className="text-lg font-semibold text-[#1C1917]">
                    {result.skipped}
                  </div>
                  <div className="text-[11px] font-medium text-[#57534E]">
                    Skipped
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-1.5 text-xs font-medium text-[#1C1917]">
                  Cleaning Log ({result.cleaningLog?.length || 0})
                </h3>
                <div className="max-h-48 overflow-y-auto rounded-lg border border-[#E7E5E4] bg-[#FAF8F6] p-3 font-mono text-[11px] leading-relaxed text-[#57534E]">
                  {result.cleaningLog?.length > 0 ? (
                    <ul className="space-y-1">
                      {result.cleaningLog.map((entry, idx) => (
                        <li key={idx}>• {entry}</li>
                      ))}
                    </ul>
                  ) : (
                    <span>No formatting adjustments were needed.</span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
