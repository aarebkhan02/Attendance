import React, { useState, useEffect, useMemo } from 'react';
import api from '../../api/client';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { AlertBanner, EmptyState } from '../common/Feedback';
import { Save, Users, CheckCircle2, Info } from 'lucide-react';

const STATUS_OPTIONS = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'];

const STATUS_ACTIVE_CLASS = {
  PRESENT: 'bg-emerald-600 text-white border-emerald-600',
  ABSENT: 'bg-rose-600 text-white border-rose-600',
  LATE: 'bg-amber-500 text-white border-amber-500',
  EXCUSED: 'bg-indigo-600 text-white border-indigo-600'
};

export const AddAttendanceModal = ({ isOpen, onClose, onSuccess }) => {
  // Dropdown lists
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [sessions, setSessions] = useState([]);

  // Selected cascading IDs
  const [departmentId, setDepartmentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [sessionId, setSessionId] = useState('');

  // Loading & UI state
  const [loadingDropdowns, setLoadingDropdowns] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Loaded session & section students
  const [selectedSessionMeta, setSelectedSessionMeta] = useState(null);
  const [students, setStudents] = useState([]);

  // Reset form cleanly whenever modal opens/closes
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setDepartmentId('');
    setCourseId('');
    setSemesterId('');
    setSectionId('');
    setSubjectId('');
    setSessionId('');
    setCourses([]);
    setSemesters([]);
    setSections([]);
    setSubjects([]);
    setSessions([]);
    setSelectedSessionMeta(null);
    setStudents([]);
    setError('');

    const loadDepartments = async () => {
      try {
        setLoadingDropdowns(true);
        const res = await api.get('/api/academic/departments');
        if (!cancelled) {
          setDepartments(res.data?.data || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Failed to load departments.');
        }
      } finally {
        if (!cancelled) setLoadingDropdowns(false);
      }
    };

    loadDepartments();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Fetch courses when department changes
  useEffect(() => {
    if (!isOpen || !departmentId) {
      setCourses([]);
      return;
    }

    let cancelled = false;
    const loadCourses = async () => {
      try {
        setLoadingDropdowns(true);
        const res = await api.get(`/api/academic/courses?departmentId=${departmentId}`);
        if (!cancelled) setCourses(res.data?.data || []);
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load courses.');
      } finally {
        if (!cancelled) setLoadingDropdowns(false);
      }
    };

    loadCourses();
    return () => {
      cancelled = true;
    };
  }, [isOpen, departmentId]);

  // Fetch semesters when course changes
  useEffect(() => {
    if (!isOpen || !courseId) {
      setSemesters([]);
      return;
    }

    let cancelled = false;
    const loadSemesters = async () => {
      try {
        setLoadingDropdowns(true);
        const res = await api.get(`/api/academic/semesters?courseId=${courseId}`);
        if (!cancelled) setSemesters(res.data?.data || []);
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load semesters.');
      } finally {
        if (!cancelled) setLoadingDropdowns(false);
      }
    };

    loadSemesters();
    return () => {
      cancelled = true;
    };
  }, [isOpen, courseId]);

  // Fetch sections and subjects when semester changes
  useEffect(() => {
    if (!isOpen || !semesterId) {
      setSections([]);
      setSubjects([]);
      return;
    }

    const semObj = semesters.find((s) => Number(s.id) === Number(semesterId));
    let cancelled = false;

    const loadSectionsAndSubjects = async () => {
      try {
        setLoadingDropdowns(true);
        const requests = [api.get(`/api/academic/sections?semesterId=${semesterId}`)];
        if (courseId && semObj?.semester_number) {
          requests.push(
            api.get(`/api/academic/subjects?courseId=${courseId}&semesterNumber=${semObj.semester_number}`)
          );
        }

        const [secRes, subRes] = await Promise.all(requests);
        if (!cancelled) {
          setSections(secRes.data?.data || []);
          setSubjects(subRes?.data?.data || []);
        }
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load sections or subjects.');
      } finally {
        if (!cancelled) setLoadingDropdowns(false);
      }
    };

    loadSectionsAndSubjects();
    return () => {
      cancelled = true;
    };
  }, [isOpen, semesterId, courseId, semesters]);

  // Fetch existing non-cancelled class sessions when section and subject are selected
  useEffect(() => {
    if (!isOpen || !sectionId || !subjectId) {
      setSessions([]);
      return;
    }

    let cancelled = false;
    const loadSessions = async () => {
      try {
        setLoadingSessions(true);
        const res = await api.get(`/api/sessions?sectionId=${sectionId}&subjectId=${subjectId}`);
        if (!cancelled) {
          const eligible = (res.data?.data || []).filter((s) => s.status !== 'CANCELLED');
          setSessions(eligible);
        }
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load class sessions.');
      } finally {
        if (!cancelled) setLoadingSessions(false);
      }
    };

    loadSessions();
    return () => {
      cancelled = true;
    };
  }, [isOpen, sectionId, subjectId]);

  // Fetch students belonging to the selected session's section
  useEffect(() => {
    if (!isOpen || !sessionId) {
      setSelectedSessionMeta(null);
      setStudents([]);
      return;
    }

    let cancelled = false;
    const loadSessionStudents = async () => {
      try {
        setLoadingStudents(true);
        setError('');
        const res = await api.get(`/api/attendance/session/${sessionId}/section-students`);
        if (!cancelled && res.data?.success) {
          setSelectedSessionMeta(res.data.session || null);
          const list = (res.data.students || []).map((st) => ({
            ...st,
            alreadyMarked: Boolean(st.existing_attendance_id),
            status: st.existing_attendance_id ? st.existing_status : 'PRESENT',
            remarks: st.existing_remarks || ''
          }));
          setStudents(list);
        }
      } catch (err) {
        if (!cancelled) {
          setSelectedSessionMeta(null);
          setStudents([]);
          setError(err.response?.data?.message || 'Failed to load students for the selected session.');
        }
      } finally {
        if (!cancelled) setLoadingStudents(false);
      }
    };

    loadSessionStudents();
    return () => {
      cancelled = true;
    };
  }, [isOpen, sessionId]);

  const handleDepartmentChange = (val) => {
    setDepartmentId(val);
    setCourseId('');
    setSemesterId('');
    setSectionId('');
    setSubjectId('');
    setSessionId('');
    setError('');
  };

  const handleCourseChange = (val) => {
    setCourseId(val);
    setSemesterId('');
    setSectionId('');
    setSubjectId('');
    setSessionId('');
    setError('');
  };

  const handleSemesterChange = (val) => {
    setSemesterId(val);
    setSectionId('');
    setSubjectId('');
    setSessionId('');
    setError('');
  };

  const handleSectionChange = (val) => {
    setSectionId(val);
    setSessionId('');
    setError('');
  };

  const handleSubjectChange = (val) => {
    setSubjectId(val);
    setSessionId('');
    setError('');
  };

  const unmarkedStudents = useMemo(
    () => students.filter((st) => !st.alreadyMarked),
    [students]
  );

  const alreadyMarkedCount = students.length - unmarkedStudents.length;

  const statusCounts = useMemo(() => {
    const counts = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };
    for (const st of unmarkedStudents) {
      if (counts[st.status] !== undefined) counts[st.status] += 1;
    }
    return counts;
  }, [unmarkedStudents]);

  const updateStudentField = (studentId, field, value) => {
    setStudents((prev) =>
      prev.map((st) =>
        st.student_id === studentId && !st.alreadyMarked ? { ...st, [field]: value } : st
      )
    );
  };

  const applyBulkStatus = (nextStatus) => {
    setStudents((prev) =>
      prev.map((st) => (st.alreadyMarked ? st : { ...st, status: nextStatus }))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || !sessionId || unmarkedStudents.length === 0) return;

    try {
      setSaving(true);
      setError('');

      const payload = {
        sessionId: Number(sessionId),
        records: unmarkedStudents.map((st) => ({
          studentId: st.student_id,
          status: st.status,
          remarks: st.remarks.trim() || null
        }))
      };

      const res = await api.post('/api/attendance', payload);
      onSuccess?.(res.data?.message || 'Attendance records added successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save attendance records.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!saving) onClose?.();
      }}
      title="Add Attendance"
      subtitle="Select department, academic unit, and an active class session to record section attendance."
      maxWidth="max-w-4xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="ui-btn-secondary w-full sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="add-attendance-form"
            disabled={saving || loadingStudents || !sessionId || unmarkedStudents.length === 0}
            className="ui-btn-primary w-full sm:w-auto"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Attendance'}</span>
          </button>
        </>
      }
    >
      <form id="add-attendance-form" onSubmit={handleSubmit} className="space-y-5">
        <AlertBanner type="error" message={error} onDismiss={() => setError('')} />

        {/* Cascading Selection Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div>
            <label htmlFor="add-att-dept" className="ui-label">Department *</label>
            <select
              id="add-att-dept"
              required
              value={departmentId}
              onChange={(e) => handleDepartmentChange(e.target.value)}
              disabled={saving || (loadingDropdowns && departments.length === 0)}
              className="ui-select text-xs sm:text-sm"
            >
              <option value="">Select Department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.code} - {d.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="add-att-course" className="ui-label">Course *</label>
            <select
              id="add-att-course"
              required
              value={courseId}
              onChange={(e) => handleCourseChange(e.target.value)}
              disabled={saving || !departmentId || courses.length === 0}
              className="ui-select text-xs sm:text-sm"
            >
              <option value="">
                {!departmentId
                  ? 'Select Department First'
                  : courses.length === 0
                  ? 'No courses available'
                  : 'Select Course'}
              </option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.code} - {c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="add-att-sem" className="ui-label">Semester *</label>
            <select
              id="add-att-sem"
              required
              value={semesterId}
              onChange={(e) => handleSemesterChange(e.target.value)}
              disabled={saving || !courseId || semesters.length === 0}
              className="ui-select text-xs sm:text-sm"
            >
              <option value="">
                {!courseId
                  ? 'Select Course First'
                  : semesters.length === 0
                  ? 'No semesters available'
                  : 'Select Semester'}
              </option>
              {semesters.map((s) => (
                <option key={s.id} value={s.id}>
                  Semester {s.semester_number}
                  {s.term ? ` (${s.term})` : ''}
                  {s.academic_year ? ` - ${s.academic_year}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="add-att-sec" className="ui-label">Section *</label>
            <select
              id="add-att-sec"
              required
              value={sectionId}
              onChange={(e) => handleSectionChange(e.target.value)}
              disabled={saving || !semesterId || sections.length === 0}
              className="ui-select text-xs sm:text-sm"
            >
              <option value="">
                {!semesterId
                  ? 'Select Semester First'
                  : sections.length === 0
                  ? 'No sections available'
                  : 'Select Section'}
              </option>
              {sections.map((sec) => (
                <option key={sec.id} value={sec.id}>{sec.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="add-att-sub" className="ui-label">Subject *</label>
            <select
              id="add-att-sub"
              required
              value={subjectId}
              onChange={(e) => handleSubjectChange(e.target.value)}
              disabled={saving || !semesterId || subjects.length === 0}
              className="ui-select text-xs sm:text-sm"
            >
              <option value="">
                {!semesterId
                  ? 'Select Semester First'
                  : subjects.length === 0
                  ? 'No subjects available'
                  : 'Select Subject'}
              </option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>{sub.code} - {sub.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="add-att-session" className="ui-label">Class Session *</label>
            <select
              id="add-att-session"
              required
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              disabled={saving || loadingSessions || !sectionId || !subjectId || sessions.length === 0}
              className="ui-select text-xs sm:text-sm"
            >
              <option value="">
                {!sectionId || !subjectId
                  ? 'Select Section & Subject First'
                  : loadingSessions
                  ? 'Loading sessions...'
                  : sessions.length === 0
                  ? 'No sessions found'
                  : 'Select Class Session'}
              </option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.session_date} ({s.start_time?.slice(0, 5)}) · {s.topic || 'Class Session'} [{s.status}]
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Helpful feedback when section + subject chosen but no eligible sessions exist */}
        {sectionId && subjectId && !loadingSessions && sessions.length === 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2.5">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              No active class sessions exist for the selected section and subject. Start or schedule a class session before adding attendance.
            </span>
          </div>
        )}

        {/* Loaded Session Students Section */}
        {sessionId && (
          <div className="space-y-3 pt-2 border-t border-slate-100">
            {loadingStudents ? (
              <div className="space-y-2.5 animate-pulse py-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-12 bg-slate-100 rounded-xl" />
                ))}
              </div>
            ) : students.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No active students in this section"
                description="There are no active students assigned to the selected session's section."
              />
            ) : (
              <>
                {/* Session Metadata + Summary + Bulk Status Controls */}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/90 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    {selectedSessionMeta && (
                      <p className="text-xs font-semibold text-slate-800">
                        {selectedSessionMeta.subject_code} - {selectedSessionMeta.subject_name} ({selectedSessionMeta.section_name})
                        <span className="text-slate-500 font-normal">
                          {' '}• {selectedSessionMeta.session_date} ({selectedSessionMeta.start_time?.slice(0, 5)})
                        </span>
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-semibold tabular-nums">
                        Total: {students.length}
                      </span>
                      {alreadyMarkedCount > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-700 font-semibold tabular-nums">
                          Already Marked: {alreadyMarkedCount}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 tabular-nums">
                        P: {statusCounts.PRESENT}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 font-bold border border-rose-200 tabular-nums">
                        A: {statusCounts.ABSENT}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 font-bold border border-amber-200 tabular-nums">
                        L: {statusCounts.LATE}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-bold border border-indigo-200 tabular-nums">
                        E: {statusCounts.EXCUSED}
                      </span>
                    </div>
                  </div>

                  {unmarkedStudents.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mr-1">
                        Bulk Mark:
                      </span>
                      {STATUS_OPTIONS.map((statusOption) => (
                        <button
                          key={statusOption}
                          type="button"
                          disabled={saving}
                          onClick={() => applyBulkStatus(statusOption)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          All {statusOption.charAt(0) + statusOption.slice(1).toLowerCase()}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {unmarkedStudents.length === 0 && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                    <span>
                      Attendance has already been recorded for all students in this section for this session. Use the Edit button in the Attendance Records table to modify existing entries.
                    </span>
                  </div>
                )}

                {/* Mobile Student Cards */}
                <div className="md:hidden divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                  {students.map((st) => (
                    <div key={st.student_id} className="p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {st.first_name} {st.last_name}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500">
                            Roll: {st.roll_number} • Adm: {st.admission_number}
                          </p>
                        </div>
                        <Badge status={st.status} />
                      </div>

                      {st.alreadyMarked ? (
                        <p className="text-[11px] font-medium text-slate-500 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
                          Already recorded ({st.existing_marked_mode || 'MANUAL'})
                          {st.remarks ? ` — "${st.remarks}"` : ''}
                        </p>
                      ) : (
                        <>
                          <div className="grid grid-cols-4 gap-1.5">
                            {STATUS_OPTIONS.map((stKey) => {
                              const selected = st.status === stKey;
                              return (
                                <button
                                  key={stKey}
                                  type="button"
                                  disabled={saving}
                                  onClick={() => updateStudentField(st.student_id, 'status', stKey)}
                                  className={`min-h-[38px] rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                    selected
                                      ? STATUS_ACTIVE_CLASS[stKey]
                                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                  }`}
                                >
                                  {stKey.slice(0, 1) + stKey.slice(1).toLowerCase()}
                                </button>
                              );
                            })}
                          </div>
                          <input
                            type="text"
                            maxLength={255}
                            disabled={saving}
                            placeholder="Optional remarks..."
                            aria-label={`Remarks for ${st.first_name} ${st.last_name}`}
                            value={st.remarks}
                            onChange={(e) => updateStudentField(st.student_id, 'remarks', e.target.value)}
                            className="ui-input text-xs min-h-[36px] py-1.5"
                          />
                        </>
                      )}
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                      <tr>
                        <th className="py-3 px-3.5">Student Name</th>
                        <th className="py-3 px-3.5">Roll Number</th>
                        <th className="py-3 px-3.5">Admission No.</th>
                        <th className="py-3 px-3.5">Attendance Status</th>
                        <th className="py-3 px-3.5">Remarks (Optional)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {students.map((st) => (
                        <tr
                          key={st.student_id}
                          className={st.alreadyMarked ? 'bg-slate-50/70' : 'hover:bg-slate-50/80 transition-colors'}
                        >
                          <td className="py-2.5 px-3.5 font-semibold text-slate-900 whitespace-nowrap">
                            {st.first_name} {st.last_name}
                          </td>
                          <td className="py-2.5 px-3.5 font-mono font-bold text-slate-800 whitespace-nowrap">
                            {st.roll_number}
                          </td>
                          <td className="py-2.5 px-3.5 font-mono text-slate-600 whitespace-nowrap">
                            {st.admission_number}
                          </td>
                          <td className="py-2.5 px-3.5">
                            {st.alreadyMarked ? (
                              <div className="inline-flex items-center gap-1.5">
                                <Badge status={st.status} />
                                <span className="text-[11px] text-slate-500 font-medium">
                                  Already marked
                                </span>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1">
                                {STATUS_OPTIONS.map((stKey) => {
                                  const selected = st.status === stKey;
                                  return (
                                    <button
                                      key={stKey}
                                      type="button"
                                      disabled={saving}
                                      onClick={() => updateStudentField(st.student_id, 'status', stKey)}
                                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                        selected
                                          ? STATUS_ACTIVE_CLASS[stKey]
                                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                                      }`}
                                    >
                                      {stKey}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3.5 min-w-[170px]">
                            {st.alreadyMarked ? (
                              <span className="text-[11px] text-slate-500">
                                {st.remarks || '—'}
                              </span>
                            ) : (
                              <input
                                type="text"
                                maxLength={255}
                                disabled={saving}
                                placeholder="Optional remarks"
                                aria-label={`Remarks for ${st.first_name} ${st.last_name}`}
                                value={st.remarks}
                                onChange={(e) => updateStudentField(st.student_id, 'remarks', e.target.value)}
                                className="ui-input text-xs min-h-[34px] py-1 px-2.5"
                              />
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </form>
    </Modal>
  );
};
