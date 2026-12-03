import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { AlertBanner, ErrorState, EmptyState } from '../../components/common/Feedback';
import { normalizeSections } from '../../utils/sectionUtils';
import { Search, Plus, Upload, Users, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';

export const StudentsManagement = () => {
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [sections, setSections] = useState([]);

  // Selected filters
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedSem, setSelectedSem] = useState('');
  const [selectedSec, setSelectedSec] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [message, setMessage] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [formData, setFormData] = useState({
    email: '',
    admissionNumber: '',
    rollNumber: '',
    firstName: '',
    lastName: '',
    gender: 'MALE',
    phone: '',
    departmentId: '',
    courseId: '',
    semesterId: '',
    sectionId: ''
  });

  const [importJson, setImportJson] = useState('');

  // Derived cascading dropdown options for Filter Bar
  const filterCourses = selectedDept
    ? courses.filter((c) => Number(c.department_id) === Number(selectedDept))
    : courses;
  const filterCourseIds = new Set(filterCourses.map((c) => Number(c.id)));
  const filterSemesters = semesters.filter((s) => {
    if (selectedCourse) return Number(s.course_id) === Number(selectedCourse);
    if (selectedDept) return filterCourseIds.has(Number(s.course_id));
    return true;
  });
  const filterSemesterIds = new Set(filterSemesters.map((s) => Number(s.id)));
  const filterSections = sections.filter((sec) => {
    if (selectedSem) return Number(sec.semester_id) === Number(selectedSem);
    if (selectedCourse || selectedDept) return filterSemesterIds.has(Number(sec.semester_id));
    return true;
  });

  // Derived cascading dropdown options for Add Student Modal
  const modalCourses = formData.departmentId
    ? courses.filter((c) => Number(c.department_id) === Number(formData.departmentId))
    : [];
  const modalSemesters = formData.courseId
    ? semesters.filter((s) => Number(s.course_id) === Number(formData.courseId))
    : [];
  const modalSections = formData.semesterId
    ? sections.filter((sec) => Number(sec.semester_id) === Number(formData.semesterId))
    : [];

  const handleModalDepartmentChange = (departmentId) => {
    setFormData((prev) => ({
      ...prev,
      departmentId,
      courseId: '',
      semesterId: '',
      sectionId: ''
    }));
  };

  const handleModalCourseChange = (courseId) => {
    setFormData((prev) => ({
      ...prev,
      courseId,
      semesterId: '',
      sectionId: ''
    }));
  };

  const handleModalSemesterChange = (semesterId) => {
    setFormData((prev) => ({
      ...prev,
      semesterId,
      sectionId: ''
    }));
  };

  const fetchDropdowns = async () => {
    try {
      const [deptRes, courseRes, semRes, secRes] = await Promise.all([
        api.get('/api/academic/departments'),
        api.get('/api/academic/courses'),
        api.get('/api/academic/semesters'),
        api.get('/api/academic/sections')
      ]);
      setDepartments(deptRes.data?.data || []);
      setCourses(courseRes.data?.data || []);
      setSemesters(semRes.data?.data || []);
      setSections(normalizeSections(secRes.data?.data || []));
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStudents = async (page = 1) => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({
        page,
        limit: 15,
        search
      });
      if (selectedDept) params.append('departmentId', selectedDept);
      if (selectedCourse) params.append('courseId', selectedCourse);
      if (selectedSem) params.append('semesterId', selectedSem);
      if (selectedSec) params.append('sectionId', selectedSec);

      const res = await api.get(`/api/students?${params.toString()}`);
      if (res.data?.success) {
        setStudents(res.data.data || []);
        setPagination(res.data.pagination || { total: 0, page: 1, limit: 15, totalPages: 1 });
      } else {
        setError('Unable to load student directory.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load students.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDropdowns();
  }, []);

  useEffect(() => {
    fetchStudents(1);
  }, [search, selectedDept, selectedCourse, selectedSem, selectedSec]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setModalError('');
      await api.post('/api/students', formData);
      setShowAddModal(false);
      setMessage('Student added and enrolled in subjects successfully!');
      fetchStudents(1);
    } catch (err) {
      setModalError(err.response?.data?.message || 'Error creating student');
    } finally {
      setSubmitting(false);
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setModalError('');
      const parsed = JSON.parse(importJson);
      const res = await api.post('/api/students/import', { students: parsed });
      setShowImportModal(false);
      setImportJson('');
      setMessage(res.data.message);
      fetchStudents(1);
    } catch (err) {
      setModalError(err.response?.data?.message || err.message || 'Invalid JSON format or import failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDeleteStudent = async () => {
    if (!deleteTarget || deleting) return;
    try {
      setDeleting(true);
      setMessage('');
      setDeleteError('');
      await api.delete(`/api/students/${deleteTarget.id}`);
      const deletedName = `${deleteTarget.first_name} ${deleteTarget.last_name}`.trim();
      const admissionNo = deleteTarget.admission_number;
      setDeleteTarget(null);
      setMessage(
        admissionNo
          ? `Student "${deletedName}" (${admissionNo}) has been permanently deleted.`
          : `Student "${deletedName}" has been permanently deleted.`
      );
      const nextPage = students.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page;
      fetchStudents(nextPage);
    } catch (err) {
      setDeleteTarget(null);
      setDeleteError(err.response?.data?.message || 'Error deleting student.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Directory"
        subtitle="Manage student registrations, academic enrollments, and credentials."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setModalError('');
                setShowImportModal(true);
              }}
              className="ui-btn-secondary w-full sm:w-auto"
            >
              <Upload className="w-4 h-4" />
              <span>Import JSON</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setModalError('');
                const firstDeptId = departments[0]?.id ? String(departments[0].id) : '';
                const firstCourse = firstDeptId
                  ? courses.find((c) => Number(c.department_id) === Number(firstDeptId))
                  : null;
                const firstCourseId = firstCourse?.id ? String(firstCourse.id) : '';
                const firstSem = firstCourseId
                  ? semesters.find((s) => Number(s.course_id) === Number(firstCourseId))
                  : null;
                const firstSemId = firstSem?.id ? String(firstSem.id) : '';
                const firstSec = firstSemId
                  ? sections.find((sec) => Number(sec.semester_id) === Number(firstSemId))
                  : null;
                const firstSecId = firstSec?.id ? String(firstSec.id) : '';
                setFormData({
                  email: '',
                  admissionNumber: `ADM${Date.now().toString().slice(-4)}`,
                  rollNumber: `CS24${Date.now().toString().slice(-2)}`,
                  firstName: '',
                  lastName: '',
                  gender: 'MALE',
                  phone: '',
                  departmentId: firstDeptId,
                  courseId: firstCourseId,
                  semesterId: firstSemId,
                  sectionId: firstSecId
                });
                setShowAddModal(true);
              }}
              className="ui-btn-primary w-full sm:w-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add Student</span>
            </button>
          </>
        }
      />

      <AlertBanner type="success" message={message} onDismiss={() => setMessage('')} />
      <AlertBanner type="error" message={deleteError} onDismiss={() => setDeleteError('')} />

      {/* Filter and Search Bar */}
      <div className="ui-card p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Search students"
            placeholder="Search name, roll..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ui-input pl-10 text-xs sm:text-sm"
          />
        </div>

        <select
          aria-label="Filter by department"
          value={selectedDept}
          onChange={(e) => {
            setSelectedDept(e.target.value);
            setSelectedCourse('');
            setSelectedSem('');
            setSelectedSec('');
          }}
          className="ui-select text-xs sm:text-sm"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.code} - {d.name}</option>
          ))}
        </select>

        <select
          aria-label="Filter by course"
          value={selectedCourse}
          onChange={(e) => {
            setSelectedCourse(e.target.value);
            setSelectedSem('');
            setSelectedSec('');
          }}
          className="ui-select text-xs sm:text-sm"
        >
          <option value="">All Courses</option>
          {filterCourses.map((c) => (
            <option key={c.id} value={c.id}>{c.code}</option>
          ))}
        </select>

        <select
          aria-label="Filter by semester"
          value={selectedSem}
          onChange={(e) => {
            setSelectedSem(e.target.value);
            setSelectedSec('');
          }}
          className="ui-select text-xs sm:text-sm"
        >
          <option value="">All Semesters</option>
          {filterSemesters.map((s) => (
            <option key={s.id} value={s.id}>
              {!selectedCourse && s.course_code ? `${s.course_code} · ` : ''}
              Semester {s.semester_number}
              {s.academic_year ? ` (${s.academic_year})` : ''}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by section"
          value={selectedSec}
          onChange={(e) => setSelectedSec(e.target.value)}
          className="ui-select text-xs sm:text-sm"
        >
          <option value="">All Sections</option>
          {filterSections.map((s) => (
            <option key={s.id} value={s.id}>
              {!selectedSem && s.course_code
                ? `${s.name} (${s.course_code} · Sem ${s.semester_number})`
                : s.name}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <ErrorState title="Failed to load students" message={error} onRetry={() => fetchStudents(pagination.page)} />
      ) : (
        <div className="ui-card overflow-hidden">
          {loading ? (
            <div className="p-5 space-y-3 animate-pulse">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 bg-slate-100 rounded-xl" />
              ))}
            </div>
          ) : students.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No students found"
              description="No student records matched the current search or filter criteria."
            />
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="md:hidden divide-y divide-slate-100">
                {students.map((st) => (
                  <div key={st.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {st.first_name} {st.last_name}
                        </p>
                        <p className="text-xs text-slate-500 break-all">{st.email}</p>
                      </div>
                      <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 shrink-0">
                        {st.roll_number}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold">
                        {st.department_code || 'CSE'}
                      </span>
                      <span>{st.course_code} • Sem {st.semester_number}</span>
                      <span>• {st.section_name}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <p className="text-[11px] text-slate-400 font-mono">
                        Admission: {st.admission_number}
                      </p>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(st)}
                        aria-label={`Delete ${st.first_name} ${st.last_name}`}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Roll Number</th>
                      <th className="py-3.5 px-4">Student Name</th>
                      <th className="py-3.5 px-4">Email</th>
                      <th className="py-3.5 px-4">Department</th>
                      <th className="py-3.5 px-4">Course & Sem</th>
                      <th className="py-3.5 px-4">Section</th>
                      <th className="py-3.5 px-4">Admission No</th>
                      <th className="py-3.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 text-xs">
                    {students.map((st) => (
                      <tr key={st.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{st.roll_number}</td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          {st.first_name} {st.last_name}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500">{st.email}</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                            {st.department_code || 'CSE'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">{st.course_code} - Sem {st.semester_number}</td>
                        <td className="py-3.5 px-4 font-medium text-slate-700">{st.section_name}</td>
                        <td className="py-3.5 px-4 font-mono text-slate-400">{st.admission_number}</td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(st)}
                            aria-label={`Delete ${st.first_name} ${st.last_name}`}
                            title="Delete student"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50/70 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Responsive Pagination Footer */}
          <div className="p-3.5 sm:px-4 bg-slate-50/80 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <span>Total: <strong className="text-slate-900">{pagination.total}</strong> students</span>
            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
              <button
                type="button"
                disabled={pagination.page <= 1 || loading}
                onClick={() => fetchStudents(pagination.page - 1)}
                className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-semibold hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
              <span className="font-medium tabular-nums">
                Page {pagination.page} of {pagination.totalPages || 1}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages || loading}
                onClick={() => fetchStudents(pagination.page + 1)}
                className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-semibold hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Enroll New Student"
        subtitle="Default initial password will be set to Student@123."
      >
        <form id="add-student-form" onSubmit={handleCreate} className="space-y-4">
          <AlertBanner type="error" message={modalError} onDismiss={() => setModalError('')} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="ui-label">First Name *</label>
              <input
                type="text"
                required
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                className="ui-input"
              />
            </div>
            <div>
              <label className="ui-label">Last Name *</label>
              <input
                type="text"
                required
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                className="ui-input"
              />
            </div>
          </div>

          <div>
            <label className="ui-label">Email Address *</label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="student@college.edu"
              className="ui-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="ui-label">Roll Number *</label>
              <input
                type="text"
                required
                value={formData.rollNumber}
                onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                className="ui-input font-mono"
              />
            </div>
            <div>
              <label className="ui-label">Admission Number *</label>
              <input
                type="text"
                required
                value={formData.admissionNumber}
                onChange={(e) => setFormData({ ...formData, admissionNumber: e.target.value })}
                className="ui-input font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="ui-label">Department *</label>
              <select
                required
                value={formData.departmentId}
                onChange={(e) => handleModalDepartmentChange(e.target.value)}
                className="ui-select"
              >
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="ui-label">Course *</label>
              <select
                required
                value={formData.courseId}
                onChange={(e) => handleModalCourseChange(e.target.value)}
                disabled={!formData.departmentId || modalCourses.length === 0}
                className="ui-select"
              >
                <option value="">
                  {!formData.departmentId
                    ? 'Select Department First'
                    : modalCourses.length === 0
                    ? 'No courses available'
                    : 'Select Course'}
                </option>
                {modalCourses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="ui-label">Semester *</label>
              <select
                required
                value={formData.semesterId}
                onChange={(e) => handleModalSemesterChange(e.target.value)}
                disabled={!formData.courseId || modalSemesters.length === 0}
                className="ui-select"
              >
                <option value="">
                  {!formData.courseId
                    ? 'Select Course First'
                    : modalSemesters.length === 0
                    ? 'No semesters available'
                    : 'Select Semester'}
                </option>
                {modalSemesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    Semester {s.semester_number}
                    {s.term ? ` (${s.term})` : ''}
                    {s.academic_year ? ` - ${s.academic_year}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="ui-label">Section *</label>
              <select
                required
                value={formData.sectionId}
                onChange={(e) => setFormData({ ...formData, sectionId: e.target.value })}
                disabled={!formData.semesterId || modalSections.length === 0}
                className="ui-select"
              >
                <option value="">
                  {!formData.semesterId
                    ? 'Select Semester First'
                    : modalSections.length === 0
                    ? 'No sections available'
                    : 'Select Section'}
                </option>
                {modalSections.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>
        </form>
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button type="button" onClick={() => setShowAddModal(false)} className="ui-btn-secondary w-full sm:w-auto">
            Cancel
          </button>
          <button type="submit" form="add-student-form" disabled={submitting} className="ui-btn-primary w-full sm:w-auto">
            {submitting ? 'Creating...' : 'Create & Enroll'}
          </button>
        </div>
      </Modal>

      {/* Import JSON Modal */}
      <Modal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        title="Bulk Import Students"
        subtitle="Paste a JSON array of student objects to enroll in batch."
      >
        <form id="import-students-form" onSubmit={handleImport} className="space-y-3">
          <AlertBanner type="error" message={modalError} onDismiss={() => setModalError('')} />

          <p className="text-xs text-slate-500 break-words leading-relaxed">
            Required keys: <code className="text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">email, rollNumber, admissionNumber, firstName, lastName, departmentId, courseId, semesterId, sectionId</code>
          </p>
          <textarea
            rows="7"
            required
            value={importJson}
            onChange={(e) => setImportJson(e.target.value)}
            placeholder='[{"email":"alex@college.edu","rollNumber":"CS2405","admissionNumber":"ADM2024005","firstName":"Alex","lastName":"Rider","departmentId":1,"courseId":1,"semesterId":1,"sectionId":1}]'
            className="ui-input font-mono text-xs min-h-[160px]"
          />
          <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button type="button" onClick={() => setShowImportModal(false)} className="ui-btn-secondary w-full sm:w-auto">
              Cancel
            </button>
            <button type="submit" form="import-students-form" disabled={submitting} className="ui-btn-primary w-full sm:w-auto">
              {submitting ? 'Importing...' : 'Import Students'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={confirmDeleteStudent}
        title="Permanently Delete Student"
        message={
          deleteTarget ? (
            <span className="block space-y-2">
              <span className="block font-semibold text-slate-900">
                {deleteTarget.first_name} {deleteTarget.last_name}
              </span>
              <span className="block text-xs font-mono text-slate-600">
                Admission No: {deleteTarget.admission_number || 'N/A'}
              </span>
              <span className="block text-sm font-medium text-rose-700">
                This action permanently deletes this student and cannot be undone.
              </span>
            </span>
          ) : ''
        }
        confirmLabel="Permanently Delete"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
};
