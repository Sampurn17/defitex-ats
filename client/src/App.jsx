import { useCallback, useEffect, useMemo, useState } from 'react';
import apiClient, { getUserRole, setUserRole } from './api/client';
import Navbar from './components/Navbar';
import JobTabs from './components/JobTabs';
import PipelineBoard from './components/PipelineBoard';
import AddJobModal from './components/modals/AddJobModal';
import AddCandidateModal from './components/modals/AddCandidateModal';
import ImportCsvModal from './components/modals/ImportCsvModal';
import PolicyDocModal from './components/modals/PolicyDocModal';
import EditCandidateModal from './components/modals/EditCandidateModal';
import EditJobModal from './components/modals/EditJobModal';
import CopilotDrawer from './components/CopilotDrawer';

export default function App() {
  const [role, setRole] = useState(() => getUserRole());
  const [jobs, setJobs] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [movingCandidateId, setMovingCandidateId] = useState(null);

  const [activeModal, setActiveModal] = useState(null);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [editingJob, setEditingJob] = useState(null);

  const refreshCandidates = useCallback(async () => {
    try {
      const [jobsRes, candidatesRes] = await Promise.all([
        apiClient.get('/jobs'),
        apiClient.get('/candidates'),
      ]);
      setJobs(jobsRes.data);
      setCandidates(candidatesRes.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to refresh pipeline.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([apiClient.get('/jobs'), apiClient.get('/candidates')])
      .then(([jobsRes, candidatesRes]) => {
        if (!active) return;
        setJobs(jobsRes.data);
        setCandidates(candidatesRes.data);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.error || 'Failed to load pipeline data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleRoleChange = (nextRole) => {
    const updated = setUserRole(nextRole);
    setRole(updated);
  };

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

  const handleJobChange = async (candidateId, newJobId) => {
    setMovingCandidateId(candidateId);
    setError('');
    try {
      const { data: updatedCandidate } = await apiClient.patch(
        `/candidates/${candidateId}`,
        { jobId: newJobId }
      );
      setCandidates((prev) =>
        prev.map((c) => (c._id === candidateId ? updatedCandidate : c))
      );
    } catch (err) {
      setError(
        err.response?.data?.error || 'Failed to update candidate role.'
      );
    } finally {
      setMovingCandidateId(null);
    }
  };

  const jobCounts = useMemo(() => {
    const counts = {};
    for (const candidate of candidates) {
      const jId = candidate.jobId?._id || candidate.jobId;
      if (jId) {
        counts[jId] = (counts[jId] || 0) + 1;
      }
    }
    return counts;
  }, [candidates]);

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return candidates.filter((c) => {
      const cJobId = c.jobId?._id || c.jobId;
      if (selectedJobId !== 'all' && cJobId !== selectedJobId) {
        return false;
      }
      if (!q) return true;

      const nameMatch = c.name?.toLowerCase().includes(q);
      const emailMatch = c.email?.toLowerCase().includes(q);
      const roleMatch = c.jobId?.title?.toLowerCase().includes(q);
      const skillsMatch = c.skills?.some((s) => s.toLowerCase().includes(q));
      return nameMatch || emailMatch || roleMatch || skillsMatch;
    });
  }, [candidates, selectedJobId, searchQuery]);

  return (
    <div className="min-h-screen bg-black text-slate-100">
      <Navbar
        role={role}
        onRoleChange={handleRoleChange}
        onNewJob={() => setActiveModal('job')}
        onAddCandidate={() => setActiveModal('candidate')}
        onImportCsv={() => setActiveModal('csv')}
        onPolicyDoc={() => setActiveModal('policy')}
      />

      <div className="flex flex-col lg:flex-row">
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6">
          {error && (
            <div className="mb-4 rounded-lg border border-blue-800 bg-[#0c1322] px-4 py-3 text-xs font-medium text-blue-200">
              {error}
            </div>
          )}

          <JobTabs
            jobs={jobs}
            selectedJobId={selectedJobId}
            onSelectJob={setSelectedJobId}
            onEditJob={setEditingJob}
            role={role}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            totalCount={candidates.length}
            jobCounts={jobCounts}
          />

          {loading ? (
            <div className="rounded-xl border border-blue-950 bg-[#070b14] p-10 text-center text-sm text-slate-400">
              Loading pipeline...
            </div>
          ) : (
            <PipelineBoard
              candidates={filteredCandidates}
              jobs={jobs}
              role={role}
              onStageChange={handleStageChange}
              onJobChange={handleJobChange}
              onSelectCandidate={setSelectedCandidate}
              movingCandidateId={movingCandidateId}
            />
          )}
        </main>

        <CopilotDrawer role={role} onActionExecuted={refreshCandidates} />
      </div>

      <AddJobModal
        isOpen={activeModal === 'job'}
        onClose={() => setActiveModal(null)}
        onCreated={(newJob) => setJobs((prev) => [newJob, ...prev])}
      />

      <AddCandidateModal
        isOpen={activeModal === 'candidate'}
        jobs={jobs}
        onClose={() => setActiveModal(null)}
        onCreated={(newCandidate) =>
          setCandidates((prev) => [newCandidate, ...prev])
        }
      />

      <ImportCsvModal
        isOpen={activeModal === 'csv'}
        jobs={jobs}
        onClose={() => setActiveModal(null)}
        onImported={refreshCandidates}
      />

      {activeModal === 'policy' && (
        <PolicyDocModal
          role={role}
          onClose={() => setActiveModal(null)}
        />
      )}

      {selectedCandidate && (
        <EditCandidateModal
          key={selectedCandidate._id}
          candidate={selectedCandidate}
          jobs={jobs}
          role={role}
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

      {editingJob && (
        <EditJobModal
          key={editingJob._id}
          job={editingJob}
          onClose={() => setEditingJob(null)}
          onUpdated={(updatedJob) =>
            setJobs((prev) =>
              prev.map((j) => (j._id === updatedJob._id ? updatedJob : j))
            )
          }
        />
      )}
    </div>
  );
}
