import { useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Upload, X } from 'lucide-react';
import apiClient from '../../api/client';

export default function ImportCsvModal({ isOpen, jobs = [], onClose, onImported }) {
  const [file, setFile] = useState(null);
  const [jobId, setJobId] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setFile(null);
    setJobId('');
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
      if (jobId) {
        formData.append('jobId', jobId);
      }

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-xl rounded-xl border border-blue-900 bg-[#070b14] shadow-2xl">
        <div className="flex items-center justify-between border-b border-blue-950 px-5 py-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-blue-400" />
            <h2 className="text-sm font-bold text-white">Import Candidates CSV</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="rounded-md p-1 text-slate-400 hover:bg-[#0c1322] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {error && (
            <div className="rounded-lg border border-blue-800 bg-[#0c1322] px-3 py-2 text-xs text-blue-200">
              {error}
            </div>
          )}

          <form onSubmit={handleUpload} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                CSV File *
              </label>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  setResult(null);
                }}
                className="w-full rounded-lg border border-blue-950 bg-black px-3 py-2 text-xs text-slate-300 file:mr-3 file:rounded file:border-0 file:bg-blue-600 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-blue-700"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Assign to Role (optional)
              </label>
              <select
                value={jobId}
                onChange={(e) => setJobId(e.target.value)}
                className="w-full rounded-lg border border-blue-950 bg-black px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="">Keep existing / Unassigned</option>
                {jobs.map((job) => (
                  <option key={job._id} value={job._id}>
                    {job.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-blue-950 bg-[#0c1322] px-4 py-2 text-xs font-semibold text-slate-300 hover:border-blue-800 hover:text-white"
              >
                {result ? 'Done' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={uploading || !file}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-600 bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Cleaning & Importing...' : 'Upload & Clean CSV'}
              </button>
            </div>
          </form>

          {result && (
            <div className="space-y-3 border-t border-blue-950 pt-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-300">
                <CheckCircle2 className="h-4 w-4 text-blue-400" />
                Import &amp; Cleaning Summary
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border border-blue-900 bg-[#0c1322] p-3 text-center">
                  <div className="text-lg font-bold text-white">
                    {result.imported}
                  </div>
                  <div className="text-[11px] font-medium text-blue-400">
                    Imported
                  </div>
                </div>
                <div className="rounded-lg border border-blue-900 bg-[#0c1322] p-3 text-center">
                  <div className="text-lg font-bold text-white">
                    {result.updated}
                  </div>
                  <div className="text-[11px] font-medium text-blue-300">
                    Updated
                  </div>
                </div>
                <div className="rounded-lg border border-blue-950 bg-black p-3 text-center">
                  <div className="text-lg font-bold text-slate-300">
                    {result.skipped}
                  </div>
                  <div className="text-[11px] font-medium text-slate-400">
                    Skipped
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-1.5 text-xs font-semibold text-slate-300">
                  Cleaning Log ({result.cleaningLog?.length || 0})
                </h3>
                <div className="max-h-48 overflow-y-auto rounded-lg border border-blue-950 bg-black p-3 font-mono text-[11px] leading-relaxed text-slate-300">
                  {result.cleaningLog?.length > 0 ? (
                    <ul className="space-y-1">
                      {result.cleaningLog.map((entry, idx) => (
                        <li key={idx} className="text-blue-200">
                          • {entry}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-slate-500">
                      No formatting adjustments were needed.
                    </span>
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
