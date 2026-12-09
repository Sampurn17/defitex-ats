import { Pencil, Search, X } from 'lucide-react';

export default function JobTabs({
  jobs = [],
  selectedJobId = 'all',
  onSelectJob,
  onEditJob,
  role = 'Recruiter',
  searchQuery = '',
  onSearchChange,
  totalCount = 0,
  jobCounts = {},
}) {
  const isViewer = role === 'Viewer';
  return (
    <section className="mb-6 flex flex-col gap-3 rounded-xl border border-blue-950 bg-[#070b14] p-4 lg:flex-row lg:items-center lg:justify-between">
      {/* Job Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onSelectJob?.('all')}
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
            selectedJobId === 'all'
              ? 'border-blue-500 bg-blue-600 text-white'
              : 'border-blue-950 bg-[#0c1322] text-slate-300 hover:border-blue-700 hover:text-white'
          }`}
        >
          <span>All Roles</span>
          <span
            className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
              selectedJobId === 'all'
                ? 'bg-blue-800 text-blue-100'
                : 'bg-[#070b14] text-blue-400'
            }`}
          >
            {totalCount}
          </span>
        </button>

        {jobs.map((job) => {
          const isSelected = selectedJobId === job._id;
          const count = jobCounts[job._id] ?? 0;
          return (
            <button
              key={job._id}
              type="button"
              onClick={() => onSelectJob?.(job._id)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isSelected
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : 'border-blue-950 bg-[#0c1322] text-slate-300 hover:border-blue-700 hover:text-white'
              }`}
            >
              <span>{job.title}</span>
              {job.status === 'Closed' && (
                <span className="rounded bg-black px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                  Closed
                </span>
              )}
              <span
                className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
                  isSelected
                    ? 'bg-blue-800 text-blue-100'
                    : 'bg-[#070b14] text-blue-400'
                }`}
              >
                {count}
              </span>
              {!isViewer && onEditJob && (
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={`Edit ${job.title}`}
                  title={`Edit ${job.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditJob(job);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      e.stopPropagation();
                      onEditJob(job);
                    }
                  }}
                  className={`rounded p-0.5 transition-colors ${
                    isSelected
                      ? 'text-blue-100 hover:bg-blue-700'
                      : 'text-slate-400 hover:bg-blue-950 hover:text-blue-300'
                  }`}
                >
                  <Pencil className="h-3 w-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search Bar */}
      <div className="relative w-full lg:w-72">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-blue-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange?.(e.target.value)}
          placeholder="Search name, skills, or role..."
          className="w-full rounded-lg border border-blue-950 bg-black py-2 pr-8 pl-9 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange?.('')}
            aria-label="Clear search"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </section>
  );
}
