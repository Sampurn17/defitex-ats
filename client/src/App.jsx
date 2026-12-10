import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import apiClient from './api/client';
import Navbar from './components/Navbar';
import CandidateList from './components/CandidateList';
import ImportCsvModal from './components/modals/ImportCsvModal';
import PolicyDocModal from './components/modals/PolicyDocModal';
import EditCandidateModal from './components/modals/EditCandidateModal';
import CopilotDrawer from './components/CopilotDrawer';

export default function App() {
  const [candidates, setCandidates] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [movingCandidateId, setMovingCandidateId] = useState(null);

  const [activeModal, setActiveModal] = useState(null);
  const [selectedCandidate, setSelectedCandidate] = useState(null);

  const refreshCandidates = useCallback(async () => {
    try {
      const { data } = await apiClient.get('/candidates');
      setCandidates(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to refresh candidates.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/candidates')
      .then(({ data }) => {
        if (!active) return;
        setCandidates(data);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.error || 'Failed to load candidates.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleStageChange = async (candidateId, newStage) => {
    setMovingCandidateId(candidateId);
    setError('');
    try {
      const { data: updatedCandidate } = await apiClient.patch(
        `/candidates/${candidateId}/stage`,
        { stage: newStage }
      );
      setCandidates((prev) =>
        prev.map((c) => (c._id === candidateId ? updatedCandidate : c))
      );
    } catch (err) {
      setError(
        err.response?.data?.error || 'Failed to update candidate stage.'
      );
    } finally {
      setMovingCandidateId(null);
    }
  };

  const handleRejectDelete = async (candidateId) => {
    setError('');
    try {
      await apiClient.delete(`/candidates/${candidateId}`);
      setCandidates((prev) => prev.filter((c) => c._id !== candidateId));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete candidate.');
    }
  };

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter((c) => {
      const nameMatch = c.name?.toLowerCase().includes(q);
      const emailMatch = c.email?.toLowerCase().includes(q);
      const roleMatch = c.jobId?.title?.toLowerCase().includes(q);
      const skillsMatch = c.skills?.some((s) => s.toLowerCase().includes(q));
      return nameMatch || emailMatch || roleMatch || skillsMatch;
    });
  }, [candidates, searchQuery]);

  return (
    <div className="min-h-screen bg-[#FAF8F6] text-[#1C1917]">
      <Navbar
        onImportCsv={() => setActiveModal('csv')}
        onPolicyDoc={() => setActiveModal('policy')}
      />

      <main className="mx-auto max-w-6xl px-6 py-8">
        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {/* Header + Search */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#1C1917]">Candidates</h2>
            <p className="text-xs text-[#57534E]">
              Showing {filteredCandidates.length} of {candidates.length} candidates
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#57534E]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, skills, or role..."
              className="w-full rounded-xl border border-[#E7E5E4] bg-white py-2 pr-8 pl-9 text-xs text-[#1C1917] placeholder-[#57534E] shadow-xs focus:border-[#4F46E5] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#57534E] hover:text-[#1C1917]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-[#E7E5E4] bg-white p-10 text-center text-sm text-[#57534E] shadow-xs">
            Loading candidates...
          </div>
        ) : (
          <CandidateList
            candidates={filteredCandidates}
            onStageChange={handleStageChange}
            onRejectDelete={handleRejectDelete}
            onSelectCandidate={setSelectedCandidate}
            movingCandidateId={movingCandidateId}
          />
        )}
      </main>

      <CopilotDrawer onActionExecuted={refreshCandidates} />

      <ImportCsvModal
        isOpen={activeModal === 'csv'}
        onClose={() => setActiveModal(null)}
        onImported={refreshCandidates}
      />

      {activeModal === 'policy' && (
        <PolicyDocModal onClose={() => setActiveModal(null)} />
      )}

      {selectedCandidate && (
        <EditCandidateModal
          key={selectedCandidate._id}
          candidate={selectedCandidate}
          onClose={() => setSelectedCandidate(null)}
          onUpdated={(updated) =>
            setCandidates((prev) =>
              prev.map((c) => (c._id === updated._id ? updated : c))
            )
          }
          onDeleted={(deletedId) =>
            setCandidates((prev) => prev.filter((c) => c._id !== deletedId))
          }
        />
      )}
    </div>
  );
}
