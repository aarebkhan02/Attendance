import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../api/client';
import { UserPlus, ShieldAlert, GraduationCap, ArrowRight, LogIn } from 'lucide-react';

export const StudentSignupPage = () => {
  const { registerStudent } = useAuth();
  const navigate = useNavigate();

  // Academic Dropdown Options
  const [options, setOptions] = useState({
    departments: [],
    courses: [],
    semesters: [],
    sections: []
  });
  const [fetchingOptions, setFetchingOptions] = useState(true);

  // Form State
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    admissionNumber: '',
    rollNumber: '',
    firstName: '',
    lastName: '',
    phone: '',
    gender: 'MALE',
    dateOfBirth: '',
    departmentId: '',
    courseId: '',
    semesterId: '',
    sectionId: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch academic options for dropdowns
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        setFetchingOptions(true);
        const res = await api.get('/api/auth/student-options');
        if (res.data?.success && res.data.data) {
          setOptions(res.data.data);
          // Set sensible defaults if available
          const depts = res.data.data.departments || [];
          if (depts.length > 0) {
            const firstDept = depts[0].id;
            const relatedCourses = (res.data.data.courses || []).filter(c => c.department_id === firstDept);
            const firstCourse = relatedCourses[0]?.id || '';
            const relatedSemesters = (res.data.data.semesters || []).filter(s => s.course_id === firstCourse);
            const firstSem = relatedSemesters[0]?.id || '';
            const relatedSections = (res.data.data.sections || []).filter(sec => sec.semester_id === firstSem);
            const firstSec = relatedSections[0]?.id || '';

            setFormData(prev => ({
              ...prev,
              departmentId: firstDept,
              courseId: firstCourse,
              semesterId: firstSem,
              sectionId: firstSec
            }));
          }
        }
      } catch (err) {
        console.error('Failed to load academic options:', err);
        setError('Could not load academic departments and courses. Please refresh.');
      } finally {
        setFetchingOptions(false);
      }
    };
    fetchOptions();
  }, []);

  // Handle department change -> cascade reset
  const handleDepartmentChange = (deptId) => {
    const dId = Number(deptId);
    const relatedCourses = options.courses.filter(c => c.department_id === dId);
    const firstCourse = relatedCourses[0]?.id || '';
    const relatedSemesters = options.semesters.filter(s => s.course_id === firstCourse);
    const firstSem = relatedSemesters[0]?.id || '';
    const relatedSections = options.sections.filter(sec => sec.semester_id === firstSem);
    const firstSec = relatedSections[0]?.id || '';

    setFormData(prev => ({
      ...prev,
      departmentId: deptId,
      courseId: firstCourse,
      semesterId: firstSem,
      sectionId: firstSec
    }));
  };

  // Handle course change -> cascade reset
  const handleCourseChange = (courseId) => {
    const cId = Number(courseId);
    const relatedSemesters = options.semesters.filter(s => s.course_id === cId);
    const firstSem = relatedSemesters[0]?.id || '';
    const relatedSections = options.sections.filter(sec => sec.semester_id === firstSem);
    const firstSec = relatedSections[0]?.id || '';

    setFormData(prev => ({
      ...prev,
      courseId,
      semesterId: firstSem,
      sectionId: firstSec
    }));
  };

  // Handle semester change -> cascade reset
  const handleSemesterChange = (semesterId) => {
    const sId = Number(semesterId);
    const relatedSections = options.sections.filter(sec => sec.semester_id === sId);
    const firstSec = relatedSections[0]?.id || '';

    setFormData(prev => ({
      ...prev,
      semesterId,
      sectionId: firstSec
    }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (!formData.departmentId || !formData.courseId || !formData.semesterId || !formData.sectionId) {
      setError('Please select your Department, Course, Semester, and Section.');
      return;
    }

    setLoading(true);

    try {
      await registerStudent({
        email: formData.email,
        password: formData.password,
        admissionNumber: formData.admissionNumber.trim(),
        rollNumber: formData.rollNumber.trim(),
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        phone: formData.phone.trim() || undefined,
        gender: formData.gender,
        dateOfBirth: formData.dateOfBirth || undefined,
        departmentId: Number(formData.departmentId),
        courseId: Number(formData.courseId),
        semesterId: Number(formData.semesterId),
        sectionId: Number(formData.sectionId)
      });

      // Redirect immediately to student dashboard upon registration
      navigate('/student');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  // Filtered dropdowns based on selections
  const filteredCourses = options.courses.filter(
    c => !formData.departmentId || c.department_id === Number(formData.departmentId)
  );

  const filteredSemesters = options.semesters.filter(
    s => !formData.courseId || s.course_id === Number(formData.courseId)
  );

  const filteredSections = options.sections.filter(
    sec => !formData.semesterId || sec.semester_id === Number(formData.semesterId)
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-2xl text-center">
        <div className="w-14 h-14 bg-blue-600 rounded-2xl mx-auto flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-blue-500/20 mb-3">
          CA
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
          Student Account Registration
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Sign up with your roll number and course to view attendance, timetables, and scan QR codes.
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-2xl">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-sm rounded-2xl border border-slate-200/80">
          {error && (
            <div className="mb-6 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-2.5 text-rose-700 text-xs font-medium">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {fetchingOptions ? (
            <div className="py-12 text-center text-slate-400 flex flex-col items-center justify-center space-y-3">
              <div className="w-7 h-7 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs">Loading academic enrollment options...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Section 1: Personal Details */}
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  1. Personal & Identity
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      First Name *
                    </label>
                    <input
                      type="text"
                      name="firstName"
                      required
                      value={formData.firstName}
                      onChange={handleChange}
                      placeholder="e.g. John"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      name="lastName"
                      required
                      value={formData.lastName}
                      onChange={handleChange}
                      placeholder="e.g. Doe"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Roll Number *
                    </label>
                    <input
                      type="text"
                      name="rollNumber"
                      required
                      value={formData.rollNumber}
                      onChange={handleChange}
                      placeholder="e.g. CS2405"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors uppercase font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Admission Number *
                    </label>
                    <input
                      type="text"
                      name="admissionNumber"
                      required
                      value={formData.admissionNumber}
                      onChange={handleChange}
                      placeholder="e.g. ADM2024005"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors uppercase font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Gender
                    </label>
                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors cursor-pointer"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+1-555-0199"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Academic Enrollment */}
              <div className="pt-2 border-t border-slate-100">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  2. Academic Program & Class
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Department *
                    </label>
                    <select
                      name="departmentId"
                      required
                      value={formData.departmentId}
                      onChange={(e) => handleDepartmentChange(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors cursor-pointer"
                    >
                      <option value="">-- Select Department --</option>
                      {options.departments.map(d => (
                        <option key={d.id} value={d.id}>
                          {d.code} - {d.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Degree Course *
                    </label>
                    <select
                      name="courseId"
                      required
                      value={formData.courseId}
                      onChange={(e) => handleCourseChange(e.target.value)}
                      disabled={filteredCourses.length === 0}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <option value="">-- Select Course --</option>
                      {filteredCourses.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.code} - {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Semester *
                    </label>
                    <select
                      name="semesterId"
                      required
                      value={formData.semesterId}
                      onChange={(e) => handleSemesterChange(e.target.value)}
                      disabled={filteredSemesters.length === 0}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <option value="">-- Select Semester --</option>
                      {filteredSemesters.map(s => (
                        <option key={s.id} value={s.id}>
                          Semester {s.semester_number} ({s.term}) - {s.academic_year}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Section *
                    </label>
                    <select
                      name="sectionId"
                      required
                      value={formData.sectionId}
                      onChange={handleChange}
                      disabled={filteredSections.length === 0}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <option value="">-- Select Section --</option>
                      {filteredSections.map(sec => (
                        <option key={sec.id} value={sec.id}>
                          {sec.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 3: Credentials */}
              <div className="pt-2 border-t border-slate-100">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  3. Account Credentials
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="studentname@college.edu"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Password * (min 6 chars)
                      </label>
                      <input
                        type="password"
                        name="password"
                        required
                        minLength={6}
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="••••••••"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Confirm Password *
                      </label>
                      <input
                        type="password"
                        name="confirmPassword"
                        required
                        minLength={6}
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        placeholder="••••••••"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-60 flex items-center justify-center space-x-2 transition-colors cursor-pointer"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Create Student Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Already have an account?</span>
            <Link
              to="/login"
              className="font-bold text-blue-600 hover:text-blue-800 flex items-center space-x-1"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign in here</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentSignupPage;
