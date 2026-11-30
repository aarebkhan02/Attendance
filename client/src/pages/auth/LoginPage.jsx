import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { LogIn, ShieldAlert, Users, GraduationCap, UserCheck, UserPlus } from 'lucide-react';

export const LoginPage = ({ defaultRole }) => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const isStudentDefault = defaultRole === 'student';
  const [email, setEmail] = useState(isStudentDefault ? 'student@college.edu' : 'admin@college.edu');
  const [password, setPassword] = useState(isStudentDefault ? 'Student@123' : 'Admin@123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fillRole = (role) => {
    setError('');
    if (role === 'admin') {
      setEmail('admin@college.edu');
      setPassword('Admin@123');
    } else if (role === 'faculty') {
      setEmail('faculty@college.edu');
      setPassword('Faculty@123');
    } else if (role === 'student') {
      setEmail('student@college.edu');
      setPassword('Student@123');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await login(email, password);
      const role = res.user?.role;
      if (role === 'admin') navigate('/admin');
      else if (role === 'faculty') navigate('/faculty');
      else if (role === 'student') navigate('/student');
      else navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-14 h-14 bg-blue-600 rounded-2xl mx-auto flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-blue-500/20 mb-4">
          CA
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
          College Student Attendance
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Secure Role-Based Attendance Management System
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm rounded-2xl sm:px-10 border border-slate-200/80">
          {/* Quick Role Fill Pills */}
          <div className="mb-6 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 text-center">
              Select Role for Testing
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillRole('admin')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center justify-center space-x-1.5 cursor-pointer ${
                  email === 'admin@college.edu'
                    ? 'bg-purple-50 border-purple-300 text-purple-700 shadow-2xs font-bold'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-purple-600" />
                <span>Admin</span>
              </button>
              <button
                type="button"
                onClick={() => fillRole('faculty')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center justify-center space-x-1.5 cursor-pointer ${
                  email === 'faculty@college.edu'
                    ? 'bg-blue-50 border-blue-300 text-blue-700 shadow-2xs font-bold'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                <span>Faculty</span>
              </button>
              <button
                type="button"
                onClick={() => fillRole('student')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center justify-center space-x-1.5 cursor-pointer ${
                  email === 'student@college.edu'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-2xs font-bold'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Student</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-2.5 text-rose-700 text-xs font-medium">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@college.edu"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-60 flex items-center justify-center space-x-2 transition-colors cursor-pointer"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </form>

          {/* New Student Sign Up Callout */}
          <div className="mt-5 p-3.5 bg-blue-50/70 border border-blue-100 rounded-xl text-center">
            <p className="text-xs text-slate-600">
              New student attending this college?
            </p>
            <Link
              to="/student/signup"
              className="mt-1 inline-flex items-center space-x-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create Student Account & Register &rarr;</span>
            </Link>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 text-center text-xs text-slate-400">
            Powered by MySQL Prepared Statements & JWT HTTP-only Cookies
          </div>
        </div>
      </div>
    </div>
  );
};
