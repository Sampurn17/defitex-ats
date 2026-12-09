import { useEffect, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import apiClient from '../../api/client';

export default function PolicyDocModal({ role = 'Recruiter', onClose }) {
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const isViewer = role === 'Viewer';

  useEffect(() => {
    let active = true;

    apiClient
      .get('/policy')
      .then(({ data }) => {
        if (active) {
          setPolicy(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.error || 'Failed to load policy document.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await apiClient.post('/policy/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setPolicy(data);
      setFile(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to upload policy document.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl border border-blue-900 bg-[#070b14] shadow-2xl">
        <div className="flex items-center justify-between border-b border-blue-950 px-5 py-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-400" />
            <h2 className="text-sm font-bold text-white">Hiring Policy Document</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1 text-slate-400 hover:bg-[#0c1322] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {error && (
            <div className="rounded-lg border border-blue-800 bg-[#0c1322] px-3 py-2 text-xs text-blue-200">
              {error}
            </div>
          )}

          {!isViewer && (
            <form
              onSubmit={handleUpload}
              className="flex flex-col gap-2.5 rounded-lg border border-blue-950 bg-[#0c1322] p-3.5 sm:flex-row sm:items-center"
            >
              <input
                type="file"
                accept=".pdf,.md,.txt"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="flex-1 text-xs text-slate-300 file:mr-3 file:rounded file:border-0 file:bg-blue-600 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-blue-700"
              />
              <button
                type="submit"
                disabled={uploading || !file}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-blue-600 bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Uploading...' : 'Upload Policy'}
              </button>
            </form>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-300">
                Current Policy
              </h3>
              {policy && (
                <span className="rounded border border-blue-900 bg-[#0c1322] px-2 py-0.5 text-[11px] text-blue-300">
                  {policy.filename}
                </span>
              )}
            </div>

            {loading ? (
              <div className="rounded-lg border border-blue-950 bg-black p-6 text-center text-xs text-slate-400">
                Loading policy...
              </div>
            ) : policy ? (
              <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-blue-950 bg-black p-4 font-sans text-xs leading-relaxed text-slate-200">
                {policy.content}
              </pre>
            ) : (
              <div className="rounded-lg border border-dashed border-blue-950 bg-black p-6 text-center text-xs text-slate-500">
                No hiring policy document has been uploaded yet.
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-blue-950 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-blue-950 bg-[#0c1322] px-4 py-1.5 text-xs font-semibold text-slate-300 hover:border-blue-800 hover:text-white"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
