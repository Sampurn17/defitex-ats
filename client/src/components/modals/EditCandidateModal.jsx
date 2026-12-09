import { useState } from 'react';
import { Trash2, UserCheck, X } from 'lucide-react';
import apiClient from '../../api/client';

const STAGES = ['Applied', 'Screening', 'Interview', 'Offer', 'Rejected'];

export default function EditCandidateModal({
  candidate,
  jobs = [],
  role = 'Recruiter',
  onClose,
  onUpdated,
  onDeleted,
}) {
  const isViewer = role === 'Viewer';

  const [name, setName] = useState(candidate?.name || '');
  const [phone, setPhone] = useState(candidate?.phone || '');
  const [jobId, setJobId] = useState(
    candidate?.jobId?._id || candidate?.jobId || ''
  );
  const [stage, setStage] = useState(candidate?.stage || 'Applied');
  const [noticePeriodDays, setNoticePeriodDays] = useState(
    String(candidate?.noticePeriodDays ?? 0)
  );
  const [skillsInput, setSkillsInput] = useState(
    Array.isArray(candidate?.skills) ? candidate.skills.join(', ') : ''
  );
  const [notes, setNotes] = useState(candidate?.notes || '');

  const [submitting, setSubmitting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  if (!candidate) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isViewer) return;

    setSubmitting(true);
    setError('');

    try {
      const skills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        jobId: jobId || null,
        stage,
        noticePeriodDays: Math.max(0, Number(noticePeriodDays) || 0),
        skills,
        notes: notes.trim(),
      };

      const { data } = await apiClient.patch(
        `/candidates/${candidate._id}`,
        payload
      );
      onUpdated?.(data);
      onClose?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update candidate.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (isViewer) return;
    setDeleting(true);
    setError('');

    try {
      await apiClient.delete(`/candidates/${candidate._id}`);
      onDeleted?.(candidate._id);
      onClose?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete candidate.');
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-lg rounded-xl border border-blue-900 bg-[#070b14] shadow-2xl">
        <div className="flex items-center justify-between border-b border-blue-950 px-5 py-4">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-blue-400" />
            <h2 className="text-sm font-bold text-white">
              {isViewer ? 'Candidate Details (Read-Only)' : 'Edit Candidate'}
            </h2>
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

        <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
          {error && (
            <div className="rounded-lg border border-blue-800 bg-[#0c1322] px-3 py-2 text-xs text-blue-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Full Name *
              </label>
              <input
                type="text"
                required
                disabled={isViewer}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-blue-950 bg-black px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none disabled:cursor-not-allowed disabled:text-slate-400"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Email (read-only)
              </label>
              <input
                type="email"
                readOnly
                disabled
                value={candidate.email || ''}
                className="w-full cursor-not-allowed rounded-lg border border-blue-950 bg-[#0c1322] px-3 py-2 text-xs text-slate-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Phone
              </label>
              <input
                type="text"
                disabled={isViewer}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-blue-950 bg-black px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none disabled:cursor-not-allowed disabled:text-slate-400"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Role
              </label>
              <select
                disabled={isViewer}
                value={jobId}
                onChange={(e) => setJobId(e.target.value)}
                className="w-full rounded-lg border border-blue-950 bg-black px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none disabled:cursor-not-allowed disabled:text-slate-400"
              >
                <option value="">Unassigned</option>
                {jobs.map((job) => (
                  <option key={job._id} value={job._id}>
                    {job.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Stage
              </label>
              <select
                disabled={isViewer}
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                className="w-full rounded-lg border border-blue-950 bg-black px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none disabled:cursor-not-allowed disabled:text-slate-400"
              >
                {STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Notice Period (days)
              </label>
              <input
                type="number"
                min="0"
                disabled={isViewer}
                value={noticePeriodDays}
                onChange={(e) => setNoticePeriodDays(e.target.value)}
                className="w-full rounded-lg border border-blue-950 bg-black px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none disabled:cursor-not-allowed disabled:text-slate-400"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Skills (comma-separated)
            </label>
            <input
              type="text"
              disabled={isViewer}
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              className="w-full rounded-lg border border-blue-950 bg-black px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none disabled:cursor-not-allowed disabled:text-slate-400"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Notes
            </label>
            <textarea
              rows={2}
              disabled={isViewer}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-blue-950 bg-black px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none disabled:cursor-not-allowed disabled:text-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {!isViewer ? (
              <div>
                {!confirmingDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-900/70 bg-black px-3 py-2 text-xs font-semibold text-red-400 hover:border-red-700 hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-red-300">
                      Are you sure?
                    </span>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleDelete}
                      className="rounded-lg border border-red-600 bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      {deleting ? 'Deleting...' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmingDelete(false)}
                      className="rounded-lg border border-blue-950 bg-[#0c1322] px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
                    >
                      No
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-blue-950 bg-[#0c1322] px-4 py-2 text-xs font-semibold text-slate-300 hover:border-blue-800 hover:text-white"
              >
                {isViewer ? 'Close' : 'Cancel'}
              </button>
              {!isViewer && (
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg border border-blue-600 bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save Changes'}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
