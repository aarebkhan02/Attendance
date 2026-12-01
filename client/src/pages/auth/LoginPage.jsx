import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { LogIn, ShieldAlert, Users, GraduationCap, UserCheck, UserPlus } from 'lucide-react';
import { PasswordInput } from '../../components/common/PasswordInput';

export const LoginPage = ({ defaultRole }) => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-12 h-12 sm:w-14 sm:h-14 bg-blue-600 rounded-2xl mx-auto flex items-center justify-center text-white font-extrabold text-xl sm:text-2xl shadow-md mb-4">
          CA
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          College Attendance
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-500">
          {defaultRole === 'student' ? 'Student Portal Sign In' : 'Role-Based Attendance Management System'}
        </p>
      </div>

      <div className="mt-6 sm:mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-6 px-4 sm:py-8 sm:px-8 shadow-card rounded-2xl border border-slate-200/80">
          {/* Quick Role Fill Pills */}
          <div className="mb-6 p-3 bg-slate-50/90 rounded-xl border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2.5 text-center">
              Select Role for Testing
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillRole('admin')}
                className={`min-h-[40px] px-2 py-2 text-xs font-semibold rounded-xl border transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                  email === 'admin@college.edu'
                    ? 'bg-purple-50 border-purple-300 text-purple-700 font-bold shadow-sm'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                <span>Admin</span>
              </button>
              <button
                type="button"
                onClick={() => fillRole('faculty')}
                className={`min-h-[40px] px-2 py-2 text-xs font-semibold rounded-xl border transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                  email === 'faculty@college.edu'
                    ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold shadow-sm'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>Faculty</span>
              </button>
              <button
                type="button"
                onClick={() => fillRole('student')}
                className={`min-h-[40px] px-2 py-2 text-xs font-semibold rounded-xl border transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                  email === 'student@college.edu'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700 font-bold shadow-sm'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Student</span>
              </button>
            </div>
          </div>

          {error && (
            <div role="alert" className="mb-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-700 text-xs font-medium">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="login-email" className="ui-label uppercase tracking-wider text-slate-600">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="ui-input"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="ui-label uppercase tracking-wider text-slate-600">
                Password
              </label>
              <PasswordInput
                id="login-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="ui-btn-primary w-full min-h-[44px] mt-2"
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
              className="mt-1.5 inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create Student Account & Register &rarr;</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
