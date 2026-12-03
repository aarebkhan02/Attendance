import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { PageHeader } from '../../components/common/PageHeader';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ErrorState, EmptyState } from '../../components/common/Feedback';
import { formatSectionName } from '../../utils/sectionUtils';
import { QrCode, RefreshCw, Users, CheckCircle2, Play } from 'lucide-react';

export const QrSessionPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState('');
  const [activeSession, setActiveSession] = useState(null);

  const [rawToken, setRawToken] = useState('');
  const [timeLeft, setTimeLeft] = useState(0);
  const [validityDuration, setValidityDuration] = useState(45);
  const [liveSubmissions, setLiveSubmissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showFinalizeConfirm, setShowFinalizeConfirm] = useState(false);
  const [finalizing, setFinalizing] = useState(false);

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    try {
      setError('');
      const res = await api.get('/api/faculty/my/assignments');
      const data = res.data?.data || [];
      setAssignments(data);
      if (location.state?.sessionId) {
        openExistingSession(location.state.sessionId);
      } else if (data.length > 0) {
        setSelectedAssignment(data[0].assignment_id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load assigned classes.');
    }
  };

  const openExistingSession = async (sessionId) => {
    try {
      const res = await api.get(`/api/sessions/${sessionId}`);
      if (res.data?.success) {
        setActiveSession(res.data.data);
        generateNewToken(sessionId);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to open session.');
    }
  };

  const startSession = async (e) => {
    e.preventDefault();
    const assignment = assignments.find((a) => a.assignment_id === parseInt(selectedAssignment, 10));
    if (!assignment) return;

    try {
      setLoading(true);
      setError('');
      const res = await api.post('/api/sessions', {
        subjectId: assignment.subject_id,
        sectionId: assignment.section_id,
        topic: 'Live QR Attendance Session',
        sessionType: 'REGULAR',
        attendanceMode: 'QR'
      });

      if (res.data?.success) {
        const s = res.data.data;
        setActiveSession({
          id: s.id,
          subject_name: assignment.subject_name,
          subject_code: assignment.subject_code,
          section_name: assignment.section_name
        });
        generateNewToken(s.id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error starting QR session');
    } finally {
      setLoading(false);
    }
  };

  const generateNewToken = async (sessionId) => {
    try {
      const sid = sessionId || activeSession?.id;
      if (!sid) return;

      const res = await api.post('/api/qr/generate', { sessionId: sid });
      if (res.data?.success) {
        const d = res.data.data;
        setRawToken(d.rawToken);
        setTimeLeft(d.expiresInSeconds);
        setValidityDuration(d.expiresInSeconds);
        fetchLiveSubmissions(sid);
      }
    } catch (err) {
      console.error('Error generating QR token:', err);
    }
  };

  const fetchLiveSubmissions = async (sessionId) => {
    try {
      const sid = sessionId || activeSession?.id;
      if (!sid) return;
      const res = await api.get(`/api/qr/live/${sid}`);
      if (res.data?.success) {
        setLiveSubmissions(res.data.data || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!activeSession || !rawToken) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          generateNewToken(activeSession.id);
          return validityDuration;
        }
        return prev - 1;
      });
    }, 1000);

    const pollTimer = setInterval(() => {
      fetchLiveSubmissions(activeSession.id);
    }, 4000);

    return () => {
      clearInterval(timer);
      clearInterval(pollTimer);
    };
  }, [activeSession, rawToken]);

  const confirmFinalize = async () => {
    try {
      setFinalizing(true);
      await api.post('/api/attendance/finalize', { sessionId: activeSession.id });
      setShowFinalizeConfirm(false);
      navigate('/faculty');
    } catch (err) {
      setShowFinalizeConfirm(false);
      setError(err.response?.data?.message || 'Error finalizing session');
    } finally {
      setFinalizing(false);
    }
  };

  const qrDisplayUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(rawToken)}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dynamic QR Attendance Generator"
        subtitle="Display a self-refreshing QR code on a projector or screen for instant student check-in."
      />

      {error && <ErrorState title="QR Session Error" message={error} onRetry={fetchAssignments} />}

      {!activeSession ? (
        <div className="ui-card p-5 sm:p-6 max-w-lg">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <QrCode className="w-4 h-4 text-indigo-600" />
            <span>Select Class for QR Attendance</span>
          </h2>

          {assignments.length === 0 ? (
            <EmptyState title="No assigned courses" description="No courses are currently assigned to your faculty profile." />
          ) : (
            <form onSubmit={startSession} className="space-y-4">
              <div>
                <label className="ui-label">Assigned Subject & Section *</label>
                <select
                  required
                  value={selectedAssignment}
                  onChange={(e) => setSelectedAssignment(e.target.value)}
                  className="ui-select"
                >
                  {assignments.map((a) => (
                    <option key={a.assignment_id} value={a.assignment_id}>
                      {a.subject_code} - {a.subject_name} ({a.section_name})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 w-full min-h-[44px] py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-sm cursor-pointer disabled:opacity-60"
              >
                <Play className="w-4 h-4" />
                <span>{loading ? 'Starting...' : 'Generate Live QR Screen'}</span>
              </button>
            </form>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Dynamic QR Screen */}
          <div className="lg:col-span-7 ui-card p-4 sm:p-6 flex flex-col items-center justify-between text-center">
            <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div className="text-left min-w-0">
                <span className="font-mono text-xs font-bold text-indigo-600">{activeSession.subject_code}</span>
                <h2 className="text-base font-bold text-slate-900 leading-tight">{activeSession.subject_name}</h2>
                <p className="text-xs text-slate-500">{formatSectionName(activeSession.section_name)}</p>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <span className="text-[11px] font-bold text-slate-400 uppercase block">Token Refresh In</span>
                <div className="inline-flex items-center gap-1.5 font-mono text-lg font-extrabold text-indigo-600 tabular-nums">
                  <RefreshCw className="w-4 h-4 animate-spin text-indigo-500" />
                  <span>{timeLeft}s</span>
                </div>
              </div>
            </div>

            {/* QR Code Container */}
            <div className="my-5 p-4 sm:p-5 bg-slate-50 rounded-2xl border-2 border-indigo-100 flex flex-col items-center justify-center w-full max-w-xs">
              {rawToken ? (
                <img
                  src={qrDisplayUrl}
                  alt="Dynamic Attendance QR"
                  className="w-52 h-52 sm:w-64 sm:h-64 object-contain rounded-xl bg-white p-2 shadow-sm"
                />
              ) : (
                <div className="w-52 h-52 sm:w-64 sm:h-64 flex items-center justify-center text-xs text-slate-400">
                  Generating Token...
                </div>
              )}
              <p className="text-[11px] font-mono text-slate-400 mt-3 truncate max-w-full">
                Token: {rawToken.slice(0, 16)}...
              </p>
            </div>

            <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => generateNewToken(activeSession.id)}
                className="ui-btn-secondary w-full sm:w-auto"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Force Refresh QR</span>
              </button>

              <button
                type="button"
                onClick={() => setShowFinalizeConfirm(true)}
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer w-full sm:w-auto"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Finalize & Close Session</span>
              </button>
            </div>
          </div>

          {/* Right: Live Feed of Submissions */}
          <div className="lg:col-span-5 ui-card flex flex-col h-[420px] lg:h-[520px] overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600" />
                <h2 className="font-bold text-slate-900 text-sm">Live Scanned Students</h2>
              </div>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0 tabular-nums">
                {liveSubmissions.length} Checked In
              </span>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2">
              {liveSubmissions.length === 0 ? (
                <EmptyState icon={QrCode} title="Waiting for check-ins" description="Students scanning the QR code will appear here automatically." />
              ) : (
                liveSubmissions.map((s) => (
                  <div key={s.id} className="p-3 flex items-center justify-between gap-2 hover:bg-slate-50 rounded-xl transition-colors">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 font-bold text-xs flex items-center justify-center shrink-0">
                        {s.first_name[0]}{s.last_name[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">{s.first_name} {s.last_name}</p>
                        <p className="text-[11px] font-mono text-slate-500">{s.roll_number}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[10px] text-slate-400 block font-mono">
                        {new Date(s.marked_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        VERIFIED
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={showFinalizeConfirm}
        onClose={() => setShowFinalizeConfirm(false)}
        onConfirm={confirmFinalize}
        title="Finalize QR Session"
        message="Finalize this QR attendance session and close the active scanner?"
        confirmLabel="Finalize & Close"
        variant="success"
        loading={finalizing}
      />
    </div>
  );
};
