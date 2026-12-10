import { useState } from 'react';
import { Trash2, UserCheck, X } from 'lucide-react';
import apiClient from '../../api/client';

const STAGES = ['Applied', 'Screening', 'Interview', 'Offer'];

export default function EditCandidateModal({
  candidate,
  onClose,
  onUpdated,
  onDeleted,
}) {
  const [name, setName] = useState(candidate?.name || '');
  const [phone, setPhone] = useState(candidate?.phone || '');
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/35 p-4">
      <div className="w-full max-w-lg rounded-xl border border-[#E7E5E4] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E7E5E4] px-5 py-4">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-[#4F46E5]" />
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Edit Candidate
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

        <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#1C1917]">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#4F46E5] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#57534E]">
                Email (read-only)
              </label>
              <input
                type="email"
                readOnly
                disabled
                value={candidate.email || ''}
                className="w-full cursor-not-allowed rounded-lg border border-[#E7E5E4] bg-[#FAF8F6] px-3 py-2 text-xs text-[#57534E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#1C1917]">
                Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#4F46E5] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#57534E]">
                Role (read-only)
              </label>
              <input
                type="text"
                readOnly
                disabled
                value={candidate.jobId?.title || 'Unassigned Role'}
                className="w-full cursor-not-allowed rounded-lg border border-[#E7E5E4] bg-[#FAF8F6] px-3 py-2 text-xs text-[#57534E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#1C1917]">
                Stage
              </label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                className="w-full rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#4F46E5] focus:outline-none"
              >
                {STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#1C1917]">
                Notice Period (days)
              </label>
              <input
                type="number"
                min="0"
                value={noticePeriodDays}
                onChange={(e) => setNoticePeriodDays(e.target.value)}
                className="w-full rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#1C1917]">
              Skills (comma-separated)
            </label>
            <input
              type="text"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              className="w-full rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#4F46E5] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#1C1917]">
              Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-[#E7E5E4] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#4F46E5] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div>
              {!confirmingDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Reject &amp; Delete
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-rose-700">
                    Are you sure?
                  </span>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDelete}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    {deleting ? 'Deleting...' : 'Confirm'}
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmingDelete(false)}
                    className="rounded-lg border border-[#E7E5E4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#57534E] hover:bg-stone-50"
                  >
                    No
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#E7E5E4] bg-white px-4 py-2 text-xs font-medium text-[#57534E] transition-colors hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
              >
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
