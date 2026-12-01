import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../api/client';
import { UserPlus, ShieldAlert, ArrowRight, LogIn } from 'lucide-react';
import { PasswordInput } from '../../components/common/PasswordInput';

export const StudentSignupPage = () => {
  const { registerStudent } = useAuth();
  const navigate = useNavigate();

  const [options, setOptions] = useState({
    departments: [],
    courses: [],
    semesters: [],
    sections: []
  });
  const [fetchingOptions, setFetchingOptions] = useState(true);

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

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        setFetchingOptions(true);
        const res = await api.get('/api/auth/student-options');
        if (res.data?.success && res.data.data) {
          setOptions(res.data.data);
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

    if (
      !formData.firstName.trim() ||
      !formData.lastName.trim() ||
      !formData.rollNumber.trim() ||
      !formData.admissionNumber.trim() ||
      !formData.phone.trim() ||
      !formData.email.trim()
    ) {
      setError('Please fill in all required personal, contact, and credential fields.');
      return;
    }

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

      navigate('/student');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-2xl text-center">
        <div className="w-12 h-12 sm:w-14 sm:h-14 bg-blue-600 rounded-2xl mx-auto flex items-center justify-center text-white font-extrabold text-xl sm:text-2xl shadow-md mb-3">
          CA
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Student Account Registration
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-lg mx-auto">
          Sign up with your roll number and course to view attendance, timetables, and scan QR codes.
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-2xl">
        <div className="bg-white py-6 px-4 sm:py-8 sm:px-8 shadow-card rounded-2xl border border-slate-200/80">
          {error && (
            <div role="alert" className="mb-6 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-700 text-xs font-medium">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {fetchingOptions ? (
            <div className="py-12 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-medium">Loading academic enrollment options...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Section 1: Personal Details */}
              <div>
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  1. Personal & Identity
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="signup-firstName" className="ui-label">First Name *</label>
                    <input
                      id="signup-firstName"
                      type="text"
                      name="firstName"
                      required
                      value={formData.firstName}
                      onChange={handleChange}
                      placeholder="e.g. John"
                      className="ui-input"
                    />
                  </div>

                  <div>
                    <label htmlFor="signup-lastName" className="ui-label">Last Name *</label>
                    <input
                      id="signup-lastName"
                      type="text"
                      name="lastName"
                      required
                      value={formData.lastName}
                      onChange={handleChange}
                      placeholder="e.g. Doe"
                      className="ui-input"
                    />
                  </div>

                  <div>
                    <label htmlFor="signup-roll" className="ui-label">Roll Number *</label>
                    <input
                      id="signup-roll"
                      type="text"
                      name="rollNumber"
                      required
                      value={formData.rollNumber}
                      onChange={handleChange}
                      placeholder="e.g. CS2405"
                      className="ui-input uppercase font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="signup-admission" className="ui-label">Admission Number *</label>
                    <input
                      id="signup-admission"
                      type="text"
                      name="admissionNumber"
                      required
                      value={formData.admissionNumber}
                      onChange={handleChange}
                      placeholder="e.g. ADM2024005"
                      className="ui-input uppercase font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="signup-gender" className="ui-label">Gender *</label>
                    <select
                      id="signup-gender"
                      name="gender"
                      required
                      value={formData.gender}
                      onChange={handleChange}
                      className="ui-select"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="signup-phone" className="ui-label">Phone Number *</label>
                    <input
                      id="signup-phone"
                      type="tel"
                      name="phone"
                      required
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+1-555-0199"
                      className="ui-input"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Academic Enrollment */}
              <div className="pt-4 border-t border-slate-100">
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  2. Academic Program & Class
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="signup-dept" className="ui-label">Department *</label>
                    <select
                      id="signup-dept"
                      name="departmentId"
                      required
                      value={formData.departmentId}
                      onChange={(e) => handleDepartmentChange(e.target.value)}
                      className="ui-select"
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
                    <label htmlFor="signup-course" className="ui-label">Degree Course *</label>
                    <select
                      id="signup-course"
                      name="courseId"
                      required
                      value={formData.courseId}
                      onChange={(e) => handleCourseChange(e.target.value)}
                      disabled={filteredCourses.length === 0}
                      className="ui-select"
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
                    <label htmlFor="signup-semester" className="ui-label">Semester *</label>
                    <select
                      id="signup-semester"
                      name="semesterId"
                      required
                      value={formData.semesterId}
                      onChange={(e) => handleSemesterChange(e.target.value)}
                      disabled={filteredSemesters.length === 0}
                      className="ui-select"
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
                    <label htmlFor="signup-section" className="ui-label">Section *</label>
                    <select
                      id="signup-section"
                      name="sectionId"
                      required
                      value={formData.sectionId}
                      onChange={handleChange}
                      disabled={filteredSections.length === 0}
                      className="ui-select"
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
              <div className="pt-4 border-t border-slate-100">
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  3. Account Credentials
                </h2>
                <div className="space-y-4">
                  <div>
                    <label htmlFor="signup-email" className="ui-label">Email Address *</label>
                    <input
                      id="signup-email"
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="studentname@college.edu"
                      className="ui-input"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="signup-password" className="ui-label">Password * (min 6 chars)</label>
                      <PasswordInput
                        id="signup-password"
                        name="password"
                        required
                        minLength={6}
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="••••••••"
                      />
                    </div>

                    <div>
                      <label htmlFor="signup-confirmPassword" className="ui-label">Confirm Password *</label>
                      <PasswordInput
                        id="signup-confirmPassword"
                        name="confirmPassword"
                        required
                        minLength={6}
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        placeholder="••••••••"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="ui-btn-primary w-full min-h-[44px]"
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

          <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <span>Already have an account?</span>
            <Link
              to="/login"
              className="font-bold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1.5 min-h-[36px] px-2"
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
