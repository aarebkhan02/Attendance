import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../../api/client';
import { Badge } from '../../components/common/Badge';
import { PageHeader } from '../../components/common/PageHeader';
import { AlertBanner, ErrorState, EmptyState } from '../../components/common/Feedback';
import {
  Save,
  Users,
  Calendar,
  BookOpen,
  CheckCheck,
  XCircle,
  Info
} from 'lucide-react';

const STATUS_OPTIONS = ['UNMARKED', 'PRESENT', 'ABSENT', 'LATE', 'EXCUSED'];

const STATUS_SELECT_STYLES = {
  PRESENT: 'border-emerald-300 bg-emerald-50/70 text-emerald-800 font-semibold',
  ABSENT: 'border-rose-300 bg-rose-50/70 text-rose-800 font-semibold',
  LATE: 'border-amber-300 bg-amber-50/70 text-amber-800 font-semibold',
  EXCUSED: 'border-indigo-300 bg-indigo-50/70 text-indigo-800 font-semibold',
  UNMARKED: 'border-slate-200 bg-slate-50 text-slate-600'
};

function getTodayLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const AddAttendancePage = () => {
  const location = useLocation();

  // Academic master options
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  // Step 1: Academic Details
  const [departmentId, setDepartmentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [sectionId, setSectionId] = useState('');

  // Step 2: Attendance Details
  const [subjectId, setSubjectId] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(getTodayLocalDate);

  // Step 3: Student Attendance Table
  const [students, setStudents] = useState([]);
  const [existingSession, setExistingSession] = useState(null);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Feedback & submission states
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadAcademicOptions = async () => {
      try {
        setLoadingOptions(true);
        setError('');
        const [deptRes, courseRes, semRes, secRes, subRes] = await Promise.all([
          api.get('/api/academic/departments'),
          api.get('/api/academic/courses'),
          api.get('/api/academic/semesters'),
          api.get('/api/academic/sections'),
          api.get('/api/academic/subjects')
        ]);

        if (!active) return;

        const deptList = deptRes.data?.data || [];
        const courseList = courseRes.data?.data || [];
        const semList = semRes.data?.data || [];
        const secList = secRes.data?.data || [];
        const subList = subRes.data?.data || [];

        setDepartments(deptList);
        setCourses(courseList);
        setSemesters(semList);
        setSections(secList);
        setSubjects(subList);

        // Optional support when navigated from a pending session link
        const incomingSessionId = location.state?.sessionId;
        if (incomingSessionId) {
          try {
            const sessRes = await api.get(`/api/attendance/session/${incomingSessionId}`);
            const sess = sessRes.data?.session;
            if (active && sess) {
              const matchedSec = secList.find((s) => Number(s.id) === Number(sess.section_id));
              const matchedSem = matchedSec
                ? semList.find((sem) => Number(sem.id) === Number(matchedSec.semester_id))
                : null;
              const matchedCourse = matchedSem
                ? courseList.find((c) => Number(c.id) === Number(matchedSem.course_id))
                : null;

              if (matchedCourse?.department_id) {
                setDepartmentId(String(matchedCourse.department_id));
              }
              if (matchedCourse?.id) {
                setCourseId(String(matchedCourse.id));
              }
              if (matchedSem?.id) {
                setSemesterId(String(matchedSem.id));
              }
              if (matchedSec?.id) {
                setSectionId(String(matchedSec.id));
              }
              if (sess.subject_id) {
                setSubjectId(String(sess.subject_id));
              }
              if (sess.session_date) {
                setAttendanceDate(String(sess.session_date).slice(0, 10));
              }
            }
          } catch (sessErr) {
            console.error('Failed to prefill session context:', sessErr);
          }
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load academic details.');
        }
      } finally {
        if (active) setLoadingOptions(false);
      }
    };

    loadAcademicOptions();
    return () => {
      active = false;
    };
  }, [location.state?.sessionId]);

  // Dependent dropdown options
  const filteredCourses = useMemo(
    () => (departmentId ? courses.filter((c) => Number(c.department_id) === Number(departmentId)) : []),
    [courses, departmentId]
  );

  const filteredSemesters = useMemo(
    () => (courseId ? semesters.filter((s) => Number(s.course_id) === Number(courseId)) : []),
    [semesters, courseId]
  );

  const filteredSections = useMemo(
    () => (semesterId ? sections.filter((sec) => Number(sec.semester_id) === Number(semesterId)) : []),
    [sections, semesterId]
  );

  const selectedSemesterObj = useMemo(
    () => semesters.find((s) => Number(s.id) === Number(semesterId)) || null,
    [semesters, semesterId]
  );

  const filteredSubjects = useMemo(() => {
    if (!courseId || !selectedSemesterObj) return [];
    return subjects.filter(
      (sub) =>
        Number(sub.course_id) === Number(courseId) &&
        Number(sub.semester_number) === Number(selectedSemesterObj.semester_number)
    );
  }, [subjects, courseId, selectedSemesterObj]);

  const allDetailsSelected = Boolean(
    departmentId && courseId && semesterId && sectionId && subjectId && attendanceDate
  );

  const fetchAttendanceSheet = useCallback(async () => {
    if (!allDetailsSelected) {
      setStudents([]);
      setExistingSession(null);
      return;
    }

    try {
      setLoadingStudents(true);
      setError('');
      const params = new URLSearchParams({
        sectionId,
        subjectId,
        date: attendanceDate
      });
      const res = await api.get(`/api/attendance/sheet?${params.toString()}`);
      if (res.data?.success) {
        setExistingSession(res.data.session || null);
        const list = (res.data.students || []).map((st) => ({
          ...st,
          currentStatus: st.status || 'UNMARKED',
          remarks: st.remarks || ''
        }));
        setStudents(list);
      } else {
        setError('Unable to load section student list.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load students for the selected section.');
      setStudents([]);
      setExistingSession(null);
    } finally {
      setLoadingStudents(false);
    }
  }, [allDetailsSelected, sectionId, subjectId, attendanceDate]);

  useEffect(() => {
    fetchAttendanceSheet();
  }, [fetchAttendanceSheet]);

  // Dependent change handlers
  const handleDepartmentChange = (val) => {
    setDepartmentId(val);
    setCourseId('');
    setSemesterId('');
    setSectionId('');
    setSubjectId('');
    setStudents([]);
    setExistingSession(null);
    setMessage('');
    setError('');
  };

  const handleCourseChange = (val) => {
    setCourseId(val);
    setSemesterId('');
    setSectionId('');
    setSubjectId('');
    setStudents([]);
    setExistingSession(null);
    setMessage('');
    setError('');
  };

  const handleSemesterChange = (val) => {
    setSemesterId(val);
    setSectionId('');
    setSubjectId('');
    setStudents([]);
    setExistingSession(null);
    setMessage('');
    setError('');
  };

  const handleSectionChange = (val) => {
    setSectionId(val);
    setMessage('');
    setError('');
  };

  const handleSubjectChange = (val) => {
    setSubjectId(val);
    setMessage('');
    setError('');
  };

  const handleDateChange = (val) => {
    setAttendanceDate(val);
    setMessage('');
    setError('');
  };

  const setStudentStatus = (studentId, status) => {
    setStudents((prev) =>
      prev.map((st) => (st.student_id === studentId ? { ...st, currentStatus: status } : st))
    );
  };

  const setStudentRemarks = (studentId, remarks) => {
    setStudents((prev) =>
      prev.map((st) => (st.student_id === studentId ? { ...st, remarks } : st))
    );
  };

  const markAll = (status) => {
    setStudents((prev) => prev.map((st) => ({ ...st, currentStatus: status })));
  };

  const handleSaveAttendance = async () => {
    if (!allDetailsSelected || students.length === 0 || saving) return;

    const hasMarked = students.some((st) => st.currentStatus !== 'UNMARKED');
    if (!existingSession && !hasMarked) {
      setError('Please select PRESENT, ABSENT, LATE, or EXCUSED for at least one student before saving.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setMessage('');

      const records = students.map((st) => ({
        studentId: st.student_id,
        status: st.currentStatus,
        remarks: st.remarks?.trim() || null
      }));

      const res = await api.post('/api/attendance/sheet', {
        sectionId: Number(sectionId),
        subjectId: Number(subjectId),
        date: attendanceDate,
        records
      });

      setMessage(res.data?.message || 'Attendance saved successfully.');
      await fetchAttendanceSheet();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  };

  const counts = useMemo(() => {
    return {
      present: students.filter((s) => s.currentStatus === 'PRESENT').length,
      absent: students.filter((s) => s.currentStatus === 'ABSENT').length,
      late: students.filter((s) => s.currentStatus === 'LATE').length,
      excused: students.filter((s) => s.currentStatus === 'EXCUSED').length,
      unmarked: students.filter((s) => s.currentStatus === 'UNMARKED').length
    };
  }, [students]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add Attendance"
        subtitle="Select academic details, subject, and attendance date to record or update student attendance."
      />

      <AlertBanner type="success" message={message} onDismiss={() => setMessage('')} />
      {error && (
        <ErrorState
          title="Attendance Notice"
          message={error}
          onRetry={allDetailsSelected ? fetchAttendanceSheet : undefined}
        />
      )}

      {/* 1. Academic Details */}
      <section className="ui-card p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">1. Academic Details</h2>
            <p className="text-xs text-slate-500">Choose department, degree course, semester, and section.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label htmlFor="att-department" className="ui-label">Department *</label>
            <select
              id="att-department"
              value={departmentId}
              disabled={loadingOptions}
              onChange={(e) => handleDepartmentChange(e.target.value)}
              className="ui-select"
            >
              <option value="">{loadingOptions ? 'Loading...' : 'Select Department'}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code ? `${d.code} - ${d.name}` : d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="att-course" className="ui-label">Degree Course *</label>
            <select
              id="att-course"
              value={courseId}
              disabled={!departmentId || filteredCourses.length === 0}
              onChange={(e) => handleCourseChange(e.target.value)}
              className="ui-select"
            >
              <option value="">
                {!departmentId
                  ? 'Select Department First'
                  : filteredCourses.length === 0
                  ? 'No courses available'
                  : 'Select Degree Course'}
              </option>
              {filteredCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code ? `${c.code} - ${c.name}` : c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="att-semester" className="ui-label">Semester *</label>
            <select
              id="att-semester"
              value={semesterId}
              disabled={!courseId || filteredSemesters.length === 0}
              onChange={(e) => handleSemesterChange(e.target.value)}
              className="ui-select"
            >
              <option value="">
                {!courseId
                  ? 'Select Degree Course First'
                  : filteredSemesters.length === 0
                  ? 'No semesters available'
                  : 'Select Semester'}
              </option>
              {filteredSemesters.map((s) => (
                <option key={s.id} value={s.id}>
                  Semester {s.semester_number}
                  {s.term ? ` (${s.term})` : ''}
                  {s.academic_year ? ` - ${s.academic_year}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="att-section" className="ui-label">Section *</label>
            <select
              id="att-section"
              value={sectionId}
              disabled={!semesterId || filteredSections.length === 0}
              onChange={(e) => handleSectionChange(e.target.value)}
              className="ui-select"
            >
              <option value="">
                {!semesterId
                  ? 'Select Semester First'
                  : filteredSections.length === 0
                  ? 'No sections available'
                  : 'Select Section'}
              </option>
              {filteredSections.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* 2. Attendance Details */}
      <section className="ui-card p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">2. Attendance Details</h2>
            <p className="text-xs text-slate-500">Select the subject and single date for recording attendance.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="att-subject" className="ui-label">Subject *</label>
            <select
              id="att-subject"
              value={subjectId}
              disabled={!semesterId || filteredSubjects.length === 0}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="ui-select"
            >
              <option value="">
                {!semesterId
                  ? 'Select Semester First'
                  : filteredSubjects.length === 0
                  ? 'No subjects found for this semester'
                  : 'Select Subject'}
              </option>
              {filteredSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} - {sub.name} ({sub.type})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="att-date" className="ui-label">Attendance Date *</label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="att-date"
                type="date"
                required
                value={attendanceDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="ui-input pl-10"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Student Attendance Table */}
      <section className="ui-card overflow-hidden">
        {!allDetailsSelected ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="Select academic details, subject, and date"
              description="Choose Department, Degree Course, Semester, Section, Subject, and Attendance Date to load students for marking."
            />
          </div>
        ) : loadingStudents ? (
          <div className="p-5 space-y-3 animate-pulse">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-xl" />
            ))}
          </div>
        ) : students.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No students found in this section"
              description="Ensure active students are enrolled or assigned to the selected section."
            />
          </div>
        ) : (
          <>
            {/* Summary & Bulk Controls */}
            <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-slate-800 mr-1">
                    {students.length} Student{students.length === 1 ? '' : 's'}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 tabular-nums">
                    Present: {counts.present}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold border border-rose-200 tabular-nums">
                    Absent: {counts.absent}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-bold border border-amber-200 tabular-nums">
                    Late: {counts.late}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold border border-indigo-200 tabular-nums">
                    Excused: {counts.excused}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-bold border border-slate-200 tabular-nums">
                    Unmarked: {counts.unmarked}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => markAll('PRESENT')}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-bold rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors cursor-pointer"
                  >
                    <CheckCheck className="w-4 h-4" />
                    <span>Mark All Present</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => markAll('ABSENT')}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-bold rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Mark All Absent</span>
                  </button>
                </div>
              </div>

              {existingSession && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-blue-50/80 border border-blue-200 text-xs text-blue-800">
                  <Info className="w-4 h-4 shrink-0 text-blue-600" />
                  <span>
                    Existing attendance loaded for <strong>{attendanceDate}</strong>
                    {existingSession.faculty_first_name
                      ? ` (Faculty: ${existingSession.faculty_first_name} ${existingSession.faculty_last_name})`
                      : ''}
                    . Saving will update existing records without creating duplicates.
                  </span>
                </div>
              )}
            </div>

            {/* Mobile Student Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {students.map((st) => (
                <div key={st.student_id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {st.first_name} {st.last_name}
                      </p>
                      <p className="text-xs font-mono text-slate-500 mt-0.5">
                        Roll: {st.roll_number} • Adm: {st.admission_number}
                      </p>
                    </div>
                    <Badge status={st.currentStatus} />
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor={`mobile-status-${st.student_id}`}
                      className="block text-[11px] font-semibold text-slate-600 uppercase"
                    >
                      Attendance Status
                    </label>
                    <select
                      id={`mobile-status-${st.student_id}`}
                      aria-label={`Attendance status for ${st.first_name} ${st.last_name}`}
                      value={st.currentStatus}
                      onChange={(e) => setStudentStatus(st.student_id, e.target.value)}
                      className={`ui-select min-h-[44px] ${STATUS_SELECT_STYLES[st.currentStatus] || ''}`}
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      placeholder="Optional remark..."
                      aria-label={`Remarks for ${st.first_name} ${st.last_name}`}
                      value={st.remarks}
                      onChange={(e) => setStudentRemarks(st.student_id, e.target.value)}
                      className="ui-input text-xs min-h-[40px]"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Student Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">Student Name</th>
                    <th className="py-3.5 px-4">Roll Number</th>
                    <th className="py-3.5 px-4">Admission Number</th>
                    <th className="py-3.5 px-4">Attendance Status</th>
                    <th className="py-3.5 px-4">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {students.map((st) => (
                    <tr key={st.student_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {st.first_name} {st.last_name}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                        {st.roll_number}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        {st.admission_number}
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`Attendance status for ${st.first_name} ${st.last_name}`}
                          value={st.currentStatus}
                          onChange={(e) => setStudentStatus(st.student_id, e.target.value)}
                          className={`ui-select min-w-[150px] max-w-[180px] py-2 min-h-[40px] text-xs ${STATUS_SELECT_STYLES[st.currentStatus] || ''}`}
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4">
                        <input
                          type="text"
                          placeholder="Optional remark..."
                          aria-label={`Remarks for ${st.first_name} ${st.last_name}`}
                          value={st.remarks}
                          onChange={(e) => setStudentRemarks(st.student_id, e.target.value)}
                          className="ui-input min-h-[38px] py-1.5 text-xs w-48 lg:w-56"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 4. Save Attendance Footer */}
            <div className="p-4 sm:p-5 bg-slate-50/80 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Saving records attendance for <strong>{attendanceDate}</strong> and associates them with the matching class session.
              </p>

              <button
                type="button"
                disabled={saving}
                onClick={handleSaveAttendance}
                className="ui-btn-primary w-full sm:w-auto min-h-[44px] px-6"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving Attendance...' : 'Save Attendance'}</span>
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
};
