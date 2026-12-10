import { useState } from 'react';
import { Briefcase, Clock, Trash2 } from 'lucide-react';

const STAGES = ['Applied', 'Screening', 'Interview', 'Offer'];

const STAGE_BADGE_CLASSES = {
  Applied: 'bg-[#E0F2FE] text-[#0369A1] border-sky-200',
  Screening: 'bg-[#FEF3C7] text-[#B45309] border-amber-200',
  Interview: 'bg-[#F3E8FF] text-[#7E22CE] border-purple-200',
  Offer: 'bg-[#DCFCE7] text-[#15803D] border-emerald-200',
};

export default function CandidateList({
  candidates = [],
  onStageChange,
  onRejectDelete,
  onSelectCandidate,
  movingCandidateId = null,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const handleConfirmDelete = async (e, candidateId) => {
    e.stopPropagation();
    setDeletingId(candidateId);
    try {
      await onRejectDelete?.(candidateId);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  if (candidates.length === 0) {
    return (
      <section className="rounded-xl border border-dashed border-[#E7E5E4] bg-white p-12 text-center text-sm text-[#57534E] shadow-xs">
        No candidates found. Import a CSV to get started.
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-xl border border-[#E7E5E4] bg-white shadow-xs">
      <div className="divide-y divide-[#E7E5E4]">
        {candidates.map((candidate) => {
          const isMoving = movingCandidateId === candidate._id;
          const isDeleting = deletingId === candidate._id;
          const isConfirming = confirmDeleteId === candidate._id;
          const noticeLabel =
            candidate.noticePeriodDays === 0
              ? 'Immediate'
              : `${candidate.noticePeriodDays ?? 0}d notice`;

          return (
            <article
              key={candidate._id}
              onClick={() => onSelectCandidate?.(candidate)}
              className="flex cursor-pointer flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-stone-50 lg:flex-row lg:items-center lg:justify-between"
            >
              {/* Left: Name, Email, Role, Notice */}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-sm font-semibold text-[#1C1917]">
                    {candidate.name}
                  </h3>
                  <span
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                      STAGE_BADGE_CLASSES[candidate.stage] ||
                      STAGE_BADGE_CLASSES.Applied
                    }`}
                  >
                    {candidate.stage}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#E7E5E4] bg-[#FAF8F6] px-2 py-0.5 text-[11px] font-medium text-[#57534E]">
                    <Clock className="h-3 w-3 text-[#57534E]" />
                    {noticeLabel}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#57534E]">
                  <span className="truncate">{candidate.email}</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1917]">
                    <Briefcase className="h-3.5 w-3.5 text-[#4F46E5]" />
                    {candidate.jobId?.title || 'Unassigned Role'}
                  </span>
                </div>
              </div>

              {/* Middle: Skills */}
              <div className="flex flex-wrap items-center gap-1.5 lg:max-w-xs">
                {candidate.skills?.slice(0, 4).map((skill, idx) => (
                  <span
                    key={`${candidate._id}-skill-${idx}`}
                    className="rounded-md border border-indigo-100 bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-medium text-[#4F46E5]"
                  >
                    {skill}
                  </span>
                ))}
                {candidate.skills?.length > 4 && (
                  <span className="rounded-md border border-[#E7E5E4] bg-[#FAF8F6] px-2 py-0.5 text-[11px] text-[#57534E]">
                    +{candidate.skills.length - 4}
                  </span>
                )}
              </div>

              {/* Right: Inline Stage Dropdown + Reject & Delete */}
              <div
                className="flex shrink-0 items-center gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                <select
                  aria-label={`Move stage for ${candidate.name}`}
                  value={candidate.stage}
                  disabled={isMoving || isDeleting}
                  onChange={(e) =>
                    onStageChange?.(candidate._id, e.target.value)
                  }
                  className="rounded-lg border border-[#E7E5E4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C1917] focus:border-[#4F46E5] focus:outline-none disabled:opacity-50"
                >
                  {STAGES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                {!isConfirming ? (
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => setConfirmDeleteId(candidate._id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Reject &amp; Delete
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium text-rose-700">
                      Are you sure?
                    </span>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={(e) => handleConfirmDelete(e, candidate._id)}
                      className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      {isDeleting ? 'Deleting...' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-md border border-[#E7E5E4] bg-white px-2 py-1 text-xs font-medium text-[#57534E] hover:bg-stone-50"
                    >
                      No
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
