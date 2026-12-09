import {
  Briefcase,
  FileText,
  ShieldCheck,
  Eye,
  Upload,
  UserPlus,
  Plus,
} from 'lucide-react';

export default function Navbar({
  role = 'Recruiter',
  onRoleChange,
  onNewJob,
  onAddCandidate,
  onImportCsv,
  onPolicyDoc,
}) {
  const isViewer = role === 'Viewer';

  const handleToggleRole = () => {
    const nextRole = isViewer ? 'Recruiter' : 'Viewer';
    onRoleChange?.(nextRole);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-blue-950 bg-black">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-700 bg-blue-600 text-white">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">
              Defitex ATS
            </h1>
            <p className="text-xs text-blue-400">
              Applicant Tracking &amp; AI Assistant
            </p>
          </div>
        </div>

        {/* Role Toggle + Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Role Toggle Switch */}
          <div className="flex items-center gap-2 rounded-lg border border-blue-950 bg-[#070b14] px-2.5 py-1.5">
            <span
              className={`flex items-center gap-1 text-xs font-medium ${
                !isViewer ? 'text-blue-400' : 'text-slate-500'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Recruiter
            </span>

            <button
              type="button"
              role="switch"
              aria-checked={isViewer}
              aria-label="Toggle user role between Recruiter and Viewer"
              onClick={handleToggleRole}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                isViewer
                  ? 'border-blue-800 bg-[#0c1322]'
                  : 'border-blue-500 bg-blue-600'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                  isViewer ? 'translate-x-4' : 'translate-x-0.5'
                }`}
              />
            </button>

            <span
              className={`flex items-center gap-1 text-xs font-medium ${
                isViewer ? 'text-blue-400' : 'text-slate-500'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Viewer
            </span>
          </div>

          {/* Action Buttons */}
          <button
            type="button"
            onClick={onNewJob}
            disabled={isViewer}
            title={isViewer ? 'Disabled in Viewer mode' : 'Create a new job'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-600 bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:border-blue-950 disabled:bg-[#070b14] disabled:text-slate-500"
          >
            <Plus className="h-3.5 w-3.5" />
            New Job
          </button>

          <button
            type="button"
            onClick={onAddCandidate}
            disabled={isViewer}
            title={isViewer ? 'Disabled in Viewer mode' : 'Add a candidate'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-900 bg-[#0c1322] px-3 py-1.5 text-xs font-semibold text-blue-200 transition-colors hover:border-blue-600 hover:bg-blue-950 disabled:cursor-not-allowed disabled:border-blue-950 disabled:bg-[#070b14] disabled:text-slate-500"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add Candidate
          </button>

          <button
            type="button"
            onClick={onImportCsv}
            disabled={isViewer}
            title={isViewer ? 'Disabled in Viewer mode' : 'Import candidates CSV'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-900 bg-[#0c1322] px-3 py-1.5 text-xs font-semibold text-blue-200 transition-colors hover:border-blue-600 hover:bg-blue-950 disabled:cursor-not-allowed disabled:border-blue-950 disabled:bg-[#070b14] disabled:text-slate-500"
          >
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </button>

          <button
            type="button"
            onClick={onPolicyDoc}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-900 bg-[#0c1322] px-3 py-1.5 text-xs font-semibold text-blue-200 transition-colors hover:border-blue-600 hover:bg-blue-950"
          >
            <FileText className="h-3.5 w-3.5" />
            Policy Doc
          </button>
        </div>
      </div>
    </header>
  );
}
