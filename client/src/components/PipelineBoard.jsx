import { Briefcase, Clock } from 'lucide-react';

const STAGES = ['Applied', 'Screening', 'Interview', 'Offer', 'Rejected'];

const STAGE_DOT_COLORS = {
  Applied: 'bg-blue-400',
  Screening: 'bg-blue-500',
  Interview: 'bg-blue-600',
  Offer: 'bg-sky-400',
  Rejected: 'bg-slate-500',
};

export default function PipelineBoard({
  candidates = [],
  jobs = [],
  role = 'Recruiter',
  onStageChange,
  onJobChange,
  onSelectCandidate,
  movingCandidateId = null,
}) {
  const isViewer = role === 'Viewer';

  return (
    <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
      {STAGES.map((stage) => {
        const stageCandidates = candidates.filter((c) => c.stage === stage);

        return (
          <div
            key={stage}
            className="flex min-h-[26rem] flex-col rounded-xl border border-blue-950 bg-[#070b14]"
          >
            {/* Column Header */}
            <div className="flex items-center justify-between border-b border-blue-950 px-3.5 py-3">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${STAGE_DOT_COLORS[stage]}`}
                />
                <h3 className="text-xs font-bold tracking-wide text-white uppercase">
                  {stage}
                </h3>
              </div>
              <span className="rounded-md border border-blue-900 bg-[#0c1322] px-2 py-0.5 text-xs font-semibold text-blue-300">
                {stageCandidates.length}
              </span>
            </div>

            {/* Cards */}
            <div className="flex flex-1 flex-col gap-3 p-3">
              {stageCandidates.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-blue-950 px-3 py-6 text-center text-xs text-slate-500">
                  No candidates in {stage}
                </div>
              ) : (
                stageCandidates.map((candidate) => {
                  const isMoving = movingCandidateId === candidate._id;
                  const noticeLabel =
                    candidate.noticePeriodDays === 0
                      ? 'Immediate'
                      : `${candidate.noticePeriodDays ?? 0}d notice`;

                  return (
                    <article
                      key={candidate._id}
                      onClick={() => onSelectCandidate?.(candidate)}
                      className={`flex flex-col gap-2.5 rounded-lg border border-blue-950 bg-[#0c1322] p-3 transition-colors hover:border-blue-700 ${
                        onSelectCandidate ? 'cursor-pointer' : ''
                      }`}
                    >
                      {/* Name + Notice Period Badge */}
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-semibold text-white leading-snug">
                          {candidate.name}
                        </h4>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded border border-blue-800 bg-[#070b14] px-1.5 py-0.5 text-[10px] font-semibold text-blue-300">
                          <Clock className="h-2.5 w-2.5 text-blue-400" />
                          {noticeLabel}
                        </span>
                      </div>

                      {/* Job Title / Compact Role Dropdown */}
                      <div
                        className="flex items-center gap-1.5 text-xs text-slate-400"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Briefcase className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                        <select
                          aria-label={`Assign role for ${candidate.name}`}
                          value={candidate.jobId?._id || candidate.jobId || ''}
                          disabled={isViewer || isMoving}
                          onChange={(e) =>
                            onJobChange?.(candidate._id, e.target.value || null)
                          }
                          title={
                            isViewer
                              ? 'Read-only in Viewer mode'
                              : 'Assign or change job role'
                          }
                          className="w-full truncate rounded border border-blue-950 bg-black px-1.5 py-1 text-xs text-slate-300 focus:border-blue-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-[#070b14] disabled:text-slate-400"
                        >
                          <option value="">Unassigned Role</option>
                          {jobs.map((job) => (
                            <option key={job._id} value={job._id}>
                              {job.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Skill Tags */}
                      {candidate.skills?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {candidate.skills.slice(0, 4).map((skill, idx) => (
                            <span
                              key={`${candidate._id}-skill-${idx}`}
                              className="rounded border border-blue-900 bg-black px-1.5 py-0.5 text-[11px] font-medium text-blue-300"
                            >
                              {skill}
                            </span>
                          ))}
                          {candidate.skills.length > 4 && (
                            <span className="rounded border border-blue-950 bg-black px-1.5 py-0.5 text-[11px] text-slate-400">
                              +{candidate.skills.length - 4}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Quick Stage-Move Dropdown */}
                      <div
                        className="pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <label
                          htmlFor={`stage-${candidate._id}`}
                          className="sr-only"
                        >
                          Move stage for {candidate.name}
                        </label>
                        <select
                          id={`stage-${candidate._id}`}
                          value={candidate.stage}
                          disabled={isViewer || isMoving}
                          onChange={(e) =>
                            onStageChange?.(candidate._id, e.target.value)
                          }
                          title={
                            isViewer
                              ? 'Read-only in Viewer mode'
                              : 'Move candidate stage'
                          }
                          className="w-full rounded-md border border-blue-900 bg-black px-2 py-1.5 text-xs font-medium text-blue-200 transition-colors focus:border-blue-500 focus:outline-none disabled:cursor-not-allowed disabled:border-blue-950 disabled:bg-[#070b14] disabled:text-slate-500"
                        >
                          {STAGES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
