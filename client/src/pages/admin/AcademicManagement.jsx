import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { AlertBanner, ErrorState, EmptyState } from '../../components/common/Feedback';
import { normalizeSections } from '../../utils/sectionUtils';
import { Building, BookOpen, Layers, Bookmark, DoorOpen, Plus } from 'lucide-react';

export const AcademicManagement = () => {
  const [activeTab, setActiveTab] = useState('departments');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classrooms, setClassrooms] = useState([]);

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [formValues, setFormValues] = useState({});
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [deptRes, courseRes, yrRes, semRes, secRes, subRes, roomRes] = await Promise.all([
        api.get('/api/academic/departments'),
        api.get('/api/academic/courses'),
        api.get('/api/academic/academic-years'),
        api.get('/api/academic/semesters'),
        api.get('/api/academic/sections'),
        api.get('/api/academic/subjects'),
        api.get('/api/academic/classrooms')
      ]);

      setDepartments(deptRes.data?.data || []);
      setCourses(courseRes.data?.data || []);
      setAcademicYears(yrRes.data?.data || []);
      setSemesters(semRes.data?.data || []);
      setSections(normalizeSections(secRes.data?.data || []));
      setSubjects(subRes.data?.data || []);
      setClassrooms(roomRes.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load academic structure.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const openCreateModal = (type) => {
    setModalType(type);
    setModalError('');
    if (type === 'subject') {
      setFormValues({ semesterNumber: 5, credits: 3 });
    } else if (type === 'semester') {
      setFormValues({
        academicYearId: academicYears[0]?.id || '',
        term: 'ODD',
        isActive: true
      });
    } else if (type === 'course') {
      setFormValues({ durationYears: 4 });
    } else if (type === 'classroom') {
      setFormValues({ capacity: 60 });
    } else {
      setFormValues({});
    }
    setShowModal(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setModalError('');
      if (modalType === 'department') {
        await api.post('/api/academic/departments', formValues);
      } else if (modalType === 'course') {
        await api.post('/api/academic/courses', formValues);
      } else if (modalType === 'semester') {
        await api.post('/api/academic/semesters', formValues);
      } else if (modalType === 'section') {
        await api.post('/api/academic/sections', formValues);
      } else if (modalType === 'subject') {
        await api.post('/api/academic/subjects', formValues);
      } else if (modalType === 'classroom') {
        await api.post('/api/academic/classrooms', formValues);
      }
      setShowModal(false);
      setMessage(`New ${modalType} created successfully.`);
      fetchAll();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Error creating entity');
    } finally {
      setSubmitting(false);
    }
  };

  const tabs = [
    { id: 'departments', label: 'Departments', singular: 'department', icon: Building, count: departments.length },
    { id: 'courses', label: 'Courses', singular: 'course', icon: BookOpen, count: courses.length },
    { id: 'semesters', label: 'Semesters', singular: 'semester', icon: Layers, count: semesters.length },
    { id: 'sections', label: 'Sections', singular: 'section', icon: Bookmark, count: sections.length },
    { id: 'subjects', label: 'Subjects', singular: 'subject', icon: BookOpen, count: subjects.length },
    { id: 'classrooms', label: 'Classrooms', singular: 'classroom', icon: DoorOpen, count: classrooms.length }
  ];

  const activeTabObj = tabs.find((t) => t.id === activeTab) || tabs[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Structure"
        subtitle="Manage academic units, courses, subjects, sections, and classrooms."
        actions={
          <button
            type="button"
            onClick={() => openCreateModal(activeTabObj.singular)}
            className="ui-btn-primary w-full sm:w-auto capitalize"
          >
            <Plus className="w-4 h-4" />
            <span>Add {activeTabObj.singular}</span>
          </button>
        }
      />

      <AlertBanner type="success" message={message} onDismiss={() => setMessage('')} />

      {/* Tabs */}
      <div className="flex overflow-x-auto gap-2 border-b border-slate-200 pb-2.5">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${isActive ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-500'}`}>
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {error ? (
        <ErrorState title="Failed to load academic data" message={error} onRetry={fetchAll} />
      ) : (
        <div className="ui-card overflow-hidden">
          {loading ? (
            <div className="p-5 space-y-3 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 bg-slate-100 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              {activeTab === 'departments' && (
                departments.length === 0 ? <EmptyState title="No departments" /> : (
                  <table className="w-full text-left text-xs min-w-[480px]">
                    <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                      <tr>
                        <th className="py-3.5 px-4">Code</th>
                        <th className="py-3.5 px-4">Department Name</th>
                        <th className="py-3.5 px-4">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {departments.map((d) => (
                        <tr key={d.id} className="hover:bg-slate-50/80">
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{d.code}</td>
                          <td className="py-3.5 px-4 font-semibold text-slate-900">{d.name}</td>
                          <td className="py-3.5 px-4 text-slate-500">{d.description || 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}

              {activeTab === 'courses' && (
                courses.length === 0 ? <EmptyState title="No courses" /> : (
                  <table className="w-full text-left text-xs min-w-[520px]">
                    <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                      <tr>
                        <th className="py-3.5 px-4">Code</th>
                        <th className="py-3.5 px-4">Course Name</th>
                        <th className="py-3.5 px-4">Department</th>
                        <th className="py-3.5 px-4">Duration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {courses.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/80">
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{c.code}</td>
                          <td className="py-3.5 px-4 font-semibold text-slate-900">{c.name}</td>
                          <td className="py-3.5 px-4">{c.department_name}</td>
                          <td className="py-3.5 px-4">{c.duration_years} Years</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}

              {activeTab === 'semesters' && (
                semesters.length === 0 ? <EmptyState title="No semesters" /> : (
                  <table className="w-full text-left text-xs min-w-[560px]">
                    <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                      <tr>
                        <th className="py-3.5 px-4">Semester</th>
                        <th className="py-3.5 px-4">Course</th>
                        <th className="py-3.5 px-4">Academic Year</th>
                        <th className="py-3.5 px-4">Term</th>
                        <th className="py-3.5 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {semesters.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/80">
                          <td className="py-3.5 px-4 font-bold text-slate-900">Semester {s.semester_number}</td>
                          <td className="py-3.5 px-4">{s.course_code} - {s.course_name}</td>
                          <td className="py-3.5 px-4">{s.academic_year}</td>
                          <td className="py-3.5 px-4">{s.term}</td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${s.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                              {s.is_active ? 'ACTIVE' : 'INACTIVE'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}

              {activeTab === 'sections' && (
                sections.length === 0 ? <EmptyState title="No sections" /> : (
                  <table className="w-full text-left text-xs min-w-[460px]">
                    <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                      <tr>
                        <th className="py-3.5 px-4">Section Name</th>
                        <th className="py-3.5 px-4">Course</th>
                        <th className="py-3.5 px-4">Semester</th>
                        <th className="py-3.5 px-4">Max Capacity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {sections.map((sec) => (
                        <tr key={sec.id} className="hover:bg-slate-50/80">
                          <td className="py-3.5 px-4 font-bold text-slate-900">{sec.name}</td>
                          <td className="py-3.5 px-4">{sec.course_code}</td>
                          <td className="py-3.5 px-4 font-medium">Semester {sec.semester_number}</td>
                          <td className="py-3.5 px-4 text-slate-500">{sec.capacity} Students</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}

              {activeTab === 'subjects' && (
                subjects.length === 0 ? <EmptyState title="No subjects" /> : (
                  <table className="w-full text-left text-xs min-w-[600px]">
                    <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                      <tr>
                        <th className="py-3.5 px-4">Code</th>
                        <th className="py-3.5 px-4">Subject Name</th>
                        <th className="py-3.5 px-4">Department</th>
                        <th className="py-3.5 px-4">Semester</th>
                        <th className="py-3.5 px-4">Type</th>
                        <th className="py-3.5 px-4">Credits</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {subjects.map((sub) => (
                        <tr key={sub.id} className="hover:bg-slate-50/80">
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{sub.code}</td>
                          <td className="py-3.5 px-4 font-semibold text-slate-900">{sub.name}</td>
                          <td className="py-3.5 px-4">{sub.department_name}</td>
                          <td className="py-3.5 px-4 font-medium">Sem {sub.semester_number}</td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                              {sub.type}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-bold text-blue-600">{sub.credits}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}

              {activeTab === 'classrooms' && (
                classrooms.length === 0 ? <EmptyState title="No classrooms" /> : (
                  <table className="w-full text-left text-xs min-w-[460px]">
                    <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                      <tr>
                        <th className="py-3.5 px-4">Room Number</th>
                        <th className="py-3.5 px-4">Building</th>
                        <th className="py-3.5 px-4">Capacity</th>
                        <th className="py-3.5 px-4">Facility Type</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {classrooms.map((room) => (
                        <tr key={room.id} className="hover:bg-slate-50/80">
                          <td className="py-3.5 px-4 font-bold text-slate-900">{room.room_number}</td>
                          <td className="py-3.5 px-4 text-slate-700">{room.building}</td>
                          <td className="py-3.5 px-4 font-medium">{room.capacity} seats</td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">
                              {room.type}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}
            </div>
          )}
        </div>
      )}

      {/* Dynamic Create Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={`Add New ${modalType.charAt(0).toUpperCase() + modalType.slice(1)}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <AlertBanner type="error" message={modalError} onDismiss={() => setModalError('')} />

          {modalType === 'department' && (
            <>
              <div>
                <label className="ui-label">Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CSE"
                  value={formValues.code || ''}
                  onChange={(e) => setFormValues({ ...formValues, code: e.target.value })}
                  className="ui-input font-mono"
                />
              </div>
              <div>
                <label className="ui-label">Department Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Computer Science & Engineering"
                  value={formValues.name || ''}
                  onChange={(e) => setFormValues({ ...formValues, name: e.target.value })}
                  className="ui-input"
                />
              </div>
            </>
          )}

          {modalType === 'course' && (
            <>
              <div>
                <label className="ui-label">Department *</label>
                <select
                  required
                  value={formValues.departmentId || ''}
                  onChange={(e) => setFormValues({ ...formValues, departmentId: e.target.value })}
                  className="ui-select"
                >
                  <option value="">Select Department</option>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.code} - {d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="ui-label">Course Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BTECH-CSE"
                  value={formValues.code || ''}
                  onChange={(e) => setFormValues({ ...formValues, code: e.target.value })}
                  className="ui-input font-mono"
                />
              </div>
              <div>
                <label className="ui-label">Course Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bachelor of Technology"
                  value={formValues.name || ''}
                  onChange={(e) => setFormValues({ ...formValues, name: e.target.value })}
                  className="ui-input"
                />
              </div>
              <div>
                <label className="ui-label">Duration (Years) *</label>
                <input
                  type="number"
                  min="1"
                  max="6"
                  required
                  value={formValues.durationYears || 4}
                  onChange={(e) => setFormValues({ ...formValues, durationYears: e.target.value })}
                  className="ui-input"
                />
              </div>
            </>
          )}

          {modalType === 'semester' && (
            <>
              <div>
                <label className="ui-label">Course *</label>
                <select
                  required
                  value={formValues.courseId || ''}
                  onChange={(e) => setFormValues({ ...formValues, courseId: e.target.value })}
                  className="ui-select"
                >
                  <option value="">Select Course</option>
                  {courses.map((c) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="ui-label">Academic Year *</label>
                <select
                  required
                  value={formValues.academicYearId || ''}
                  onChange={(e) => setFormValues({ ...formValues, academicYearId: e.target.value })}
                  className="ui-select"
                >
                  <option value="">Select Year</option>
                  {academicYears.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="ui-label">Semester Number *</label>
                  <input
                    type="number"
                    min="1"
                    max="12"
                    required
                    value={formValues.semesterNumber || ''}
                    onChange={(e) => setFormValues({ ...formValues, semesterNumber: e.target.value })}
                    className="ui-input"
                  />
                </div>
                <div>
                  <label className="ui-label">Term *</label>
                  <select
                    value={formValues.term || 'ODD'}
                    onChange={(e) => setFormValues({ ...formValues, term: e.target.value })}
                    className="ui-select"
                  >
                    <option value="ODD">ODD</option>
                    <option value="EVEN">EVEN</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="ui-label">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={formValues.startDate || ''}
                    onChange={(e) => setFormValues({ ...formValues, startDate: e.target.value })}
                    className="ui-input"
                  />
                </div>
                <div>
                  <label className="ui-label">End Date *</label>
                  <input
                    type="date"
                    required
                    value={formValues.endDate || ''}
                    onChange={(e) => setFormValues({ ...formValues, endDate: e.target.value })}
                    className="ui-input"
                  />
                </div>
              </div>
            </>
          )}

          {modalType === 'subject' && (
            <>
              <div>
                <label className="ui-label">Subject Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CS506"
                  value={formValues.code || ''}
                  onChange={(e) => setFormValues({ ...formValues, code: e.target.value })}
                  className="ui-input font-mono"
                />
              </div>
              <div>
                <label className="ui-label">Subject Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cloud Computing"
                  value={formValues.name || ''}
                  onChange={(e) => setFormValues({ ...formValues, name: e.target.value })}
                  className="ui-input"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="ui-label">Department *</label>
                  <select
                    required
                    value={formValues.departmentId || ''}
                    onChange={(e) => setFormValues({ ...formValues, departmentId: e.target.value })}
                    className="ui-select"
                  >
                    <option value="">Select</option>
                    {departments.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}
                  </select>
                </div>
                <div>
                  <label className="ui-label">Course *</label>
                  <select
                    required
                    value={formValues.courseId || ''}
                    onChange={(e) => setFormValues({ ...formValues, courseId: e.target.value })}
                    className="ui-select"
                  >
                    <option value="">Select</option>
                    {courses.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="ui-label">Semester Number *</label>
                  <input
                    type="number"
                    required
                    value={formValues.semesterNumber || 5}
                    onChange={(e) => setFormValues({ ...formValues, semesterNumber: e.target.value })}
                    className="ui-input"
                  />
                </div>
                <div>
                  <label className="ui-label">Credits *</label>
                  <input
                    type="number"
                    required
                    value={formValues.credits || 3}
                    onChange={(e) => setFormValues({ ...formValues, credits: e.target.value })}
                    className="ui-input"
                  />
                </div>
              </div>
            </>
          )}

          {modalType === 'section' && (
            <>
              <div>
                <label className="ui-label">Section Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Section C"
                  value={formValues.name || ''}
                  onChange={(e) => setFormValues({ ...formValues, name: e.target.value })}
                  className="ui-input"
                />
              </div>
              <div>
                <label className="ui-label">Semester *</label>
                <select
                  required
                  value={formValues.semesterId || ''}
                  onChange={(e) => setFormValues({ ...formValues, semesterId: e.target.value })}
                  className="ui-select"
                >
                  <option value="">Select Semester</option>
                  {semesters.map((s) => (
                    <option key={s.id} value={s.id}>
                      Sem {s.semester_number} ({s.course_code}{s.academic_year ? ` · ${s.academic_year}` : ''})
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {modalType === 'classroom' && (
            <>
              <div>
                <label className="ui-label">Room Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Room 402"
                  value={formValues.roomNumber || ''}
                  onChange={(e) => setFormValues({ ...formValues, roomNumber: e.target.value })}
                  className="ui-input"
                />
              </div>
              <div>
                <label className="ui-label">Building *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Science Block"
                  value={formValues.building || ''}
                  onChange={(e) => setFormValues({ ...formValues, building: e.target.value })}
                  className="ui-input"
                />
              </div>
              <div>
                <label className="ui-label">Capacity</label>
                <input
                  type="number"
                  value={formValues.capacity || 60}
                  onChange={(e) => setFormValues({ ...formValues, capacity: e.target.value })}
                  className="ui-input"
                />
              </div>
            </>
          )}

          <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button type="button" onClick={() => setShowModal(false)} className="ui-btn-secondary w-full sm:w-auto">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="ui-btn-primary w-full sm:w-auto">
              {submitting ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
