import { useEffect, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import apiClient from '../../api/client';

export default function PolicyDocModal({ onClose }) {
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/35 p-4">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl border border-[#E7E5E4] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E7E5E4] px-5 py-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#4F46E5]" />
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Hiring Policy Document
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1 text-[#57534E] transition-colors hover:bg-stone-100 hover:text-[#1C1917]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <form
            onSubmit={handleUpload}
            className="flex flex-col gap-2.5 rounded-lg border border-[#E7E5E4] bg-[#FAF8F6] p-3.5 sm:flex-row sm:items-center"
          >
            <input
              type="file"
              accept=".pdf,.md,.txt"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="flex-1 text-xs text-[#57534E] file:mr-3 file:rounded-md file:border-0 file:bg-[#4F46E5] file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-white hover:file:bg-indigo-700"
            />
            <button
              type="submit"
              disabled={uploading || !file}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {uploading ? 'Uploading...' : 'Upload Policy'}
            </button>
          </form>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-medium text-[#1C1917]">
                Current Policy
              </h3>
              {policy && (
                <span className="rounded-md border border-indigo-200 bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-medium text-[#4F46E5]">
                  {policy.filename}
                </span>
              )}
            </div>

            {loading ? (
              <div className="rounded-lg border border-[#E7E5E4] bg-[#FAF8F6] p-6 text-center text-xs text-[#57534E]">
                Loading policy...
              </div>
            ) : policy ? (
              <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#E7E5E4] bg-[#FAF8F6] p-4 font-sans text-xs leading-relaxed text-[#1C1917]">
                {policy.content}
              </pre>
            ) : (
              <div className="rounded-lg border border-dashed border-[#E7E5E4] bg-[#FAF8F6] p-6 text-center text-xs text-[#57534E]">
                No hiring policy document has been uploaded yet.
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-[#E7E5E4] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E7E5E4] bg-white px-4 py-1.5 text-xs font-medium text-[#57534E] transition-colors hover:bg-stone-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
