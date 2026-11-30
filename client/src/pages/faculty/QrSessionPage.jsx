import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { QrCode, RefreshCw, Users, CheckCircle2, AlertCircle, Play } from 'lucide-react';

export const QrSessionPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState('');
  const [activeSession, setActiveSession] = useState(null);

  // QR state
  const [rawToken, setRawToken] = useState('');
  const [timeLeft, setTimeLeft] = useState(0);
  const [validityDuration, setValidityDuration] = useState(45);
  const [liveSubmissions, setLiveSubmissions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    try {
      const res = await api.get('/api/faculty/my/assignments');
      const data = res.data?.data || [];
      setAssignments(data);
      if (location.state?.sessionId) {
        openExistingSession(location.state.sessionId);
      } else if (data.length > 0) {
        setSelectedAssignment(data[0].assignment_id);
      }
    } catch (err) {
      console.error(err);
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
      console.error(err);
    }
  };

  const startSession = async (e) => {
    e.preventDefault();
    const assignment = assignments.find((a) => a.assignment_id === parseInt(selectedAssignment, 10));
    if (!assignment) return;

    try {
      setLoading(true);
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
      alert(err.response?.data?.message || 'Error starting QR session');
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

  // Timer countdown and token refresh effect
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

    // Poll live student submissions every 4 seconds
    const pollTimer = setInterval(() => {
      fetchLiveSubmissions(activeSession.id);
    }, 4000);

    return () => {
      clearInterval(timer);
      clearInterval(pollTimer);
    };
  }, [activeSession, rawToken]);

  const handleFinalize = async () => {
    if (!window.confirm('Finalize QR attendance session and close scanner?')) return;
    try {
      await api.post('/api/attendance/finalize', { sessionId: activeSession.id });
      alert('Attendance finalized successfully!');
      navigate('/faculty');
    } catch (err) {
      alert(err.response?.data?.message || 'Error finalizing session');
    }
  };

  // URL that student QR scanners decode:
  // Can be the raw token, or JSON payload containing { token: rawToken }
  const qrDisplayUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(rawToken)}`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-800 tracking-tight">Dynamic QR Attendance Generator</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Display self-refreshing dynamic QR code on class projector or screen for instant student check-in.
        </p>
      </div>

      {!activeSession ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 max-w-lg">
          <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center space-x-2">
            <QrCode className="w-4 h-4 text-indigo-600" />
            <span>Select Class for QR Attendance</span>
          </h3>

          <form onSubmit={startSession} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">Assigned Subject & Section *</label>
              <select
                required
                value={selectedAssignment}
                onChange={(e) => setSelectedAssignment(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border rounded-lg font-medium"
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
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold flex items-center justify-center space-x-2 shadow-xs"
            >
              <Play className="w-4 h-4" />
              <span>{loading ? 'Starting...' : 'Generate Live QR Screen'}</span>
            </button>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Dynamic QR Screen (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 flex flex-col items-center justify-between text-center">
            <div className="w-full">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div className="text-left">
                  <span className="font-mono text-xs font-bold text-indigo-600">{activeSession.subject_code}</span>
                  <h3 className="text-base font-bold text-slate-800 leading-tight">{activeSession.subject_name}</h3>
                  <p className="text-xs text-slate-500">Section {activeSession.section_name}</p>
                </div>

                <div className="text-right">
                  <span className="text-[11px] font-bold text-slate-400 uppercase">Token Refresh in</span>
                  <div className="flex items-center space-x-1.5 font-mono text-lg font-black text-indigo-600 justify-end">
                    <RefreshCw className="w-4 h-4 animate-spin text-indigo-500" />
                    <span>{timeLeft}s</span>
                  </div>
                </div>
              </div>
            </div>

            {/* QR Code Container */}
            <div className="my-4 p-5 bg-slate-50 rounded-2xl border-2 border-indigo-100 flex flex-col items-center justify-center shadow-inner">
              {rawToken ? (
                <img
                  src={qrDisplayUrl}
                  alt="Dynamic Attendance QR"
                  className="w-64 h-64 sm:w-72 sm:h-72 object-contain rounded-xl bg-white p-2 shadow-sm"
                />
              ) : (
                <div className="w-64 h-64 flex items-center justify-center text-xs text-slate-400">
                  Generating Token...
                </div>
              )}
              <p className="text-[11px] font-mono text-slate-400 mt-3 truncate max-w-xs">
                Token: {rawToken.slice(0, 16)}...
              </p>
            </div>

            <div className="w-full flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => generateNewToken(activeSession.id)}
                className="px-3.5 py-2 text-xs font-bold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center space-x-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Force Refresh QR</span>
              </button>

              <button
                type="button"
                onClick={handleFinalize}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center space-x-1.5 shadow-xs"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Finalize & Close Session</span>
              </button>
            </div>
          </div>

          {/* Right: Live Feed of Submissions (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-col h-[520px]">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 rounded-t-2xl">
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4 text-emerald-600" />
                <h3 className="font-bold text-slate-800 text-sm">Live Scanned Students</h3>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                {liveSubmissions.length} Checked In
              </span>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2">
              {liveSubmissions.length === 0 ? (
                <div className="py-20 text-center text-xs text-slate-400">
                  Waiting for students to scan QR code...
                </div>
              ) : (
                liveSubmissions.map((s) => (
                  <div key={s.id} className="p-3 flex items-center justify-between hover:bg-slate-50 rounded-lg transition-colors">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-bold text-xs flex items-center justify-center">
                        {s.first_name[0]}{s.last_name[0]}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">{s.first_name} {s.last_name}</p>
                        <p className="text-[11px] font-mono text-slate-500">{s.roll_number}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block font-mono">
                        {new Date(s.marked_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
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
    </div>
  );
};
