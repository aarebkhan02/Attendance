import React, { useState, useEffect, useMemo } from 'react';
import api from '../../api/client';
import { Modal } from '../common/Modal';
import { AlertBanner, EmptyState } from '../common/Feedback';
import { normalizeSections } from '../../utils/sectionUtils';
import { Users, Calendar, Save, Search, Info } from 'lucide-react';

function getTodayLocalDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const AddAttendanceModal = ({ isOpen, onClose, onSaved }) => {
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [sections, setSections] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(false);

  const [departmentId, setDepartmentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(getTodayLocalDate);

  const [students, setStudents] = useState([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [existingSession, setExistingSession] = useState(null);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    setError('');
    setHasLoaded(false);
    setStudents([]);
    setExistingSession(null);

    const loadAcademicOptions = async () => {
      try {
        setLoadingOptions(true);
        const [deptRes, courseRes, semRes, secRes] = await Promise.all([
          api.get('/api/academic/departments'),
          api.get('/api/academic/courses'),
          api.get('/api/academic/semesters'),
          api.get('/api/academic/sections')
        ]);

        if (!active) return;
        setDepartments(deptRes.data?.data || []);
        setCourses(courseRes.data?.data || []);
        setSemesters(semRes.data?.data || []);
        setSections(normalizeSections(secRes.data?.data || []));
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
  }, [isOpen]);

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

  const canLoadStudents = Boolean(
    departmentId && courseId && semesterId && sectionId && attendanceDate && !loadingStudents && !saving
  );

  const resetLoadedStudents = () => {
    setStudents([]);
    setHasLoaded(false);
    setExistingSession(null);
    setError('');
  };

  const handleDepartmentChange = (val) => {
    setDepartmentId(val);
    setCourseId('');
    setSemesterId('');
    setSectionId('');
    resetLoadedStudents();
  };

  const handleCourseChange = (val) => {
    setCourseId(val);
    setSemesterId('');
    setSectionId('');
    resetLoadedStudents();
  };

  const handleSemesterChange = (val) => {
    setSemesterId(val);
    setSectionId('');
    resetLoadedStudents();
  };

  const handleSectionChange = (val) => {
    setSectionId(val);
    resetLoadedStudents();
  };

  const handleDateChange = (val) => {
    setAttendanceDate(val);
    resetLoadedStudents();
  };

  const handleLoadStudents = async (e) => {
    e.preventDefault();
    if (!canLoadStudents) return;

    try {
      setLoadingStudents(true);
      setError('');
      const params = new URLSearchParams({
        departmentId,
        courseId,
        semesterId,
        sectionId,
        date: attendanceDate
      });

      const res = await api.get(`/api/attendance/manual/students?${params.toString()}`);
      if (res.data?.success) {
        setExistingSession(res.data.existingSession || null);
        const list = (res.data.students || []).map((st) => ({
          ...st,
          status:
            st.existing_status === 'PRESENT' || st.existing_status === 'ABSENT'
              ? st.existing_status
              : ''
        }));
        setStudents(list);
        setHasLoaded(true);
      } else {
        setError('Unable to load students for the selected class.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load students.');
      setStudents([]);
      setHasLoaded(false);
    } finally {
      setLoadingStudents(false);
    }
  };

  const setStudentStatus = (studentId, status) => {
    setError('');
    setStudents((prev) =>
      prev.map((st) => (st.student_id === studentId ? { ...st, status } : st))
    );
  };

  const markedStudents = useMemo(
    () => students.filter((st) => st.status === 'PRESENT' || st.status === 'ABSENT'),
    [students]
  );

  const presentCount = useMemo(
    () => students.filter((st) => st.status === 'PRESENT').length,
    [students]
  );

  const absentCount = useMemo(
    () => students.filter((st) => st.status === 'ABSENT').length,
    [students]
  );

  const handleSaveAttendance = async () => {
    if (saving || !hasLoaded) return;

    if (markedStudents.length === 0) {
      setError('Please mark at least one student as PRESENT or ABSENT before saving.');
      return;
    }

    try {
      setSaving(true);
      setError('');

      const res = await api.post('/api/attendance/manual/mark', {
        departmentId: Number(departmentId),
        courseId: Number(courseId),
        semesterId: Number(semesterId),
        sectionId: Number(sectionId),
        date: attendanceDate,
        records: markedStudents.map((st) => ({
          studentId: st.student_id,
          status: st.status
        }))
      });

      onSaved?.(res.data?.message || 'Attendance saved successfully.');
      onClose?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save attendance.');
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
      subtitle="Select class details and attendance date, load students, and mark PRESENT or ABSENT."
      maxWidth="max-w-4xl"
      footer={
        <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-600 tabular-nums">
            {hasLoaded && students.length > 0 ? (
              <>
                Marked <strong>{markedStudents.length}</strong> of <strong>{students.length}</strong>
                {' '}•{' '}
                <span className="text-emerald-700 font-semibold">Present: {presentCount}</span>
                {' '}•{' '}
                <span className="text-rose-700 font-semibold">Absent: {absentCount}</span>
              </>
            ) : (
              'Load students to record attendance.'
            )}
          </p>

          <div className="flex flex-col-reverse sm:flex-row gap-2 w-full sm:w-auto">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="ui-btn-secondary w-full sm:w-auto"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!hasLoaded || markedStudents.length === 0 || saving}
              onClick={handleSaveAttendance}
              className="ui-btn-primary w-full sm:w-auto"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving Attendance...' : 'Save Attendance'}</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <AlertBanner type="error" message={error} onDismiss={() => setError('')} />

        {/* Selection Form */}
        <form
          onSubmit={handleLoadStudents}
          className="p-4 bg-slate-50/80 border border-slate-200 rounded-2xl space-y-3.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="manual-dept" className="ui-label">Department / Branch *</label>
              <select
                id="manual-dept"
                required
                disabled={loadingOptions || saving}
                value={departmentId}
                onChange={(e) => handleDepartmentChange(e.target.value)}
                className="ui-select bg-white"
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
              <label htmlFor="manual-course" className="ui-label">Degree Course *</label>
              <select
                id="manual-course"
                required
                disabled={!departmentId || filteredCourses.length === 0 || saving}
                value={courseId}
                onChange={(e) => handleCourseChange(e.target.value)}
                className="ui-select bg-white"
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
              <label htmlFor="manual-semester" className="ui-label">Semester *</label>
              <select
                id="manual-semester"
                required
                disabled={!courseId || filteredSemesters.length === 0 || saving}
                value={semesterId}
                onChange={(e) => handleSemesterChange(e.target.value)}
                className="ui-select bg-white"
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
              <label htmlFor="manual-section" className="ui-label">Section *</label>
              <select
                id="manual-section"
                required
                disabled={!semesterId || filteredSections.length === 0 || saving}
                value={sectionId}
                onChange={(e) => handleSectionChange(e.target.value)}
                className="ui-select bg-white"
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

            <div>
              <label htmlFor="manual-date" className="ui-label">Attendance Date *</label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="manual-date"
                  type="date"
                  required
                  disabled={saving}
                  value={attendanceDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="ui-input bg-white pl-10"
                />
              </div>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={!canLoadStudents}
                className="ui-btn-primary w-full min-h-[42px]"
              >
                <Search className="w-4 h-4" />
                <span>{loadingStudents ? 'Loading Students...' : 'Load Students'}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Loaded Students Table */}
        {loadingStudents ? (
          <div className="space-y-2.5 animate-pulse py-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-xl" />
            ))}
          </div>
        ) : !hasLoaded ? (
          <EmptyState
            icon={Users}
            title="No students loaded yet"
            description="Select Department / Branch, Degree Course, Semester, Section, and Attendance Date, then click Load Students."
          />
        ) : students.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No students found"
            description="No active students match the selected department, course, semester, and section."
          />
        ) : (
          <div className="space-y-3">
            {existingSession && (
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-800">
                <Info className="w-4 h-4 shrink-0 text-blue-600" />
                <span>
                  Existing attendance loaded for <strong>{attendanceDate}</strong>. Updating statuses and saving will overwrite existing records without duplicates.
                </span>
              </div>
            )}

            {/* Mobile Card Layout */}
            <div className="md:hidden border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
              {students.map((st) => (
                <div key={st.student_id} className="p-3.5 space-y-2.5 bg-white">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {st.first_name} {st.last_name}
                    </p>
                    <p className="text-xs font-mono text-slate-500 mt-0.5">
                      Roll: {st.roll_number} • Adm: {st.admission_number}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setStudentStatus(st.student_id, 'PRESENT')}
                      className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        st.status === 'PRESENT'
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-emerald-50 hover:border-emerald-200'
                      }`}
                    >
                      PRESENT
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudentStatus(st.student_id, 'ABSENT')}
                      className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        st.status === 'ABSENT'
                          ? 'bg-rose-600 border-rose-600 text-white shadow-sm'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-rose-50 hover:border-rose-200'
                      }`}
                    >
                      ABSENT
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table Layout */}
            <div className="hidden md:block border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Roll Number</th>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Admission Number</th>
                    <th className="py-3 px-4">Attendance Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 bg-white">
                  {students.map((st) => (
                    <tr key={st.student_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{st.roll_number}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {st.first_name} {st.last_name}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600">{st.admission_number}</td>
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setStudentStatus(st.student_id, 'PRESENT')}
                            className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                              st.status === 'PRESENT'
                                ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-emerald-50 hover:border-emerald-200'
                            }`}
                          >
                            PRESENT
                          </button>
                          <button
                            type="button"
                            onClick={() => setStudentStatus(st.student_id, 'ABSENT')}
                            className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                              st.status === 'ABSENT'
                                ? 'bg-rose-600 border-rose-600 text-white shadow-sm'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-rose-50 hover:border-rose-200'
                            }`}
                          >
                            ABSENT
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
