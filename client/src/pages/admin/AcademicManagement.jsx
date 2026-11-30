import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { Building, BookOpen, Calendar, Layers, Bookmark, DoorOpen, Plus } from 'lucide-react';

export const AcademicManagement = () => {
  const [activeTab, setActiveTab] = useState('departments');
  const [loading, setLoading] = useState(false);

  // Data states
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [faculty, setFaculty] = useState([]);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [formValues, setFormValues] = useState({});

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [deptRes, courseRes, yrRes, semRes, secRes, subRes, roomRes, facRes] = await Promise.all([
        api.get('/api/academic/departments'),
        api.get('/api/academic/courses'),
        api.get('/api/academic/academic-years'),
        api.get('/api/academic/semesters'),
        api.get('/api/academic/sections'),
        api.get('/api/academic/subjects'),
        api.get('/api/academic/classrooms'),
        api.get('/api/faculty')
      ]);

      setDepartments(deptRes.data?.data || []);
      setCourses(courseRes.data?.data || []);
      setAcademicYears(yrRes.data?.data || []);
      setSemesters(semRes.data?.data || []);
      setSections(secRes.data?.data || []);
      setSubjects(subRes.data?.data || []);
      setClassrooms(roomRes.data?.data || []);
      setFaculty(facRes.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const openCreateModal = (type) => {
    setModalType(type);
    setFormValues({});
    setShowModal(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      if (modalType === 'department') {
        await api.post('/api/academic/departments', formValues);
      } else if (modalType === 'course') {
        await api.post('/api/academic/courses', formValues);
      } else if (modalType === 'academicYear') {
        await api.post('/api/academic/academic-years', formValues);
      } else if (modalType === 'semester') {
        await api.post('/api/academic/semesters', formValues);
      } else if (modalType === 'section') {
        await api.post('/api/academic/sections', formValues);
      } else if (modalType === 'subject') {
        await api.post('/api/academic/subjects', formValues);
      } else if (modalType === 'classroom') {
        await api.post('/api/academic/classrooms', formValues);
      } else if (modalType === 'assignment') {
        await api.post('/api/academic/faculty-assignments', formValues);
      }
      setShowModal(false);
      fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating entity');
    }
  };

  const tabs = [
    { id: 'departments', label: 'Departments', icon: Building, count: departments.length },
    { id: 'courses', label: 'Courses', icon: BookOpen, count: courses.length },
    { id: 'semesters', label: 'Semesters', icon: Layers, count: semesters.length },
    { id: 'sections', label: 'Sections', icon: Bookmark, count: sections.length },
    { id: 'subjects', label: 'Subjects', icon: BookOpen, count: subjects.length },
    { id: 'classrooms', label: 'Classrooms', icon: DoorOpen, count: classrooms.length },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Academic Structure</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage academic units, courses, subjects, sections and classrooms.
          </p>
        </div>

        <button
          onClick={() => {
            const singular = activeTab.slice(0, -1);
            openCreateModal(singular === 'classe' ? 'classroom' : singular);
          }}
          className="px-3.5 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center space-x-1.5 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Add New {activeTab.slice(0, -1).toUpperCase()}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto space-x-2 border-b border-slate-200 pb-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${isActive ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-500'}`}>
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {activeTab === 'departments' && (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Department Name</th>
                <th className="py-3 px-4">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {departments.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-bold text-slate-900">{d.code}</td>
                  <td className="py-3 px-4 font-semibold text-slate-800">{d.name}</td>
                  <td className="py-3 px-4 text-slate-500">{d.description || 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 'courses' && (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Course Name</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {courses.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-bold text-slate-900">{c.code}</td>
                  <td className="py-3 px-4 font-semibold text-slate-800">{c.name}</td>
                  <td className="py-3 px-4">{c.department_name}</td>
                  <td className="py-3 px-4">{c.duration_years} Years</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 'semesters' && (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">Semester Number</th>
                <th className="py-3 px-4">Course</th>
                <th className="py-3 px-4">Academic Year</th>
                <th className="py-3 px-4">Term</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {semesters.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-bold text-slate-900">Semester {s.semester_number}</td>
                  <td className="py-3 px-4">{s.course_code} - {s.course_name}</td>
                  <td className="py-3 px-4">{s.academic_year}</td>
                  <td className="py-3 px-4">{s.term}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${s.is_active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'}`}>
                      {s.is_active ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 'sections' && (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">Section Name</th>
                <th className="py-3 px-4">Course</th>
                <th className="py-3 px-4">Semester</th>
                <th className="py-3 px-4">Max Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {sections.map((sec) => (
                <tr key={sec.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-bold text-slate-900">{sec.name}</td>
                  <td className="py-3 px-4">{sec.course_code}</td>
                  <td className="py-3 px-4 font-medium">Semester {sec.semester_number}</td>
                  <td className="py-3 px-4 text-slate-500">{sec.capacity} Students</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 'subjects' && (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">Subject Code</th>
                <th className="py-3 px-4">Subject Name</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Semester</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Credits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {subjects.map((sub) => (
                <tr key={sub.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-bold text-slate-900">{sub.code}</td>
                  <td className="py-3 px-4 font-semibold text-slate-800">{sub.name}</td>
                  <td className="py-3 px-4">{sub.department_name}</td>
                  <td className="py-3 px-4 font-medium">Sem {sub.semester_number}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                      {sub.type}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-bold text-blue-600">{sub.credits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {activeTab === 'classrooms' && (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">Room Number</th>
                <th className="py-3 px-4">Building</th>
                <th className="py-3 px-4">Capacity</th>
                <th className="py-3 px-4">Facility Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {classrooms.map((room) => (
                <tr key={room.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-bold text-slate-900">{room.room_number}</td>
                  <td className="py-3 px-4 text-slate-700">{room.building}</td>
                  <td className="py-3 px-4 font-medium">{room.capacity} seats</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">
                      {room.type}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Dynamic Create Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="font-bold text-slate-800 text-base capitalize">Add New {modalType}</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 font-bold text-lg">×</button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3 text-xs">
              {modalType === 'department' && (
                <>
                  <div>
                    <label className="block font-semibold mb-1">Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. CSE"
                      value={formValues.code || ''}
                      onChange={(e) => setFormValues({ ...formValues, code: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Department Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Computer Science & Engineering"
                      value={formValues.name || ''}
                      onChange={(e) => setFormValues({ ...formValues, name: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                    />
                  </div>
                </>
              )}

              {modalType === 'subject' && (
                <>
                  <div>
                    <label className="block font-semibold mb-1">Subject Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. CS506"
                      value={formValues.code || ''}
                      onChange={(e) => setFormValues({ ...formValues, code: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Subject Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Cloud Computing"
                      value={formValues.name || ''}
                      onChange={(e) => setFormValues({ ...formValues, name: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold mb-1">Department *</label>
                      <select
                        required
                        value={formValues.departmentId || ''}
                        onChange={(e) => setFormValues({ ...formValues, departmentId: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                      >
                        <option value="">Select</option>
                        {departments.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Course *</label>
                      <select
                        required
                        value={formValues.courseId || ''}
                        onChange={(e) => setFormValues({ ...formValues, courseId: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                      >
                        <option value="">Select</option>
                        {courses.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold mb-1">Semester Number *</label>
                      <input
                        type="number"
                        required
                        value={formValues.semesterNumber || 5}
                        onChange={(e) => setFormValues({ ...formValues, semesterNumber: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Credits *</label>
                      <input
                        type="number"
                        required
                        value={formValues.credits || 3}
                        onChange={(e) => setFormValues({ ...formValues, credits: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                      />
                    </div>
                  </div>
                </>
              )}

              {modalType === 'section' && (
                <>
                  <div>
                    <label className="block font-semibold mb-1">Section Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Section C"
                      value={formValues.name || ''}
                      onChange={(e) => setFormValues({ ...formValues, name: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Semester *</label>
                    <select
                      required
                      value={formValues.semesterId || ''}
                      onChange={(e) => setFormValues({ ...formValues, semesterId: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                    >
                      <option value="">Select Semester</option>
                      {semesters.map((s) => (
                        <option key={s.id} value={s.id}>Sem {s.semester_number} ({s.course_code})</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {modalType === 'classroom' && (
                <>
                  <div>
                    <label className="block font-semibold mb-1">Room Number *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Room 402"
                      value={formValues.roomNumber || ''}
                      onChange={(e) => setFormValues({ ...formValues, roomNumber: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Building *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Science Block"
                      value={formValues.building || ''}
                      onChange={(e) => setFormValues({ ...formValues, building: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Capacity</label>
                    <input
                      type="number"
                      value={formValues.capacity || 60}
                      onChange={(e) => setFormValues({ ...formValues, capacity: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                    />
                  </div>
                </>
              )}

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-2 border rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
