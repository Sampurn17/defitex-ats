import { FileText, Upload } from 'lucide-react';

export default function Navbar({ onImportCsv, onPolicyDoc }) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E7E5E4] bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        <h1 className="text-base font-semibold tracking-tight text-[#1C1917]">
          Defitex ATS
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onImportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </button>

          <button
            type="button"
            onClick={onPolicyDoc}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E5E4] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1C1917] shadow-xs transition-colors hover:bg-stone-50"
          >
            <FileText className="h-3.5 w-3.5 text-[#57534E]" />
            Policy
          </button>
        </div>
      </div>
    </header>
  );
}
