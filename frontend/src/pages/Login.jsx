import React, { useState, useEffect } from 'react';
import { Mail, Lock, Eye, EyeOff, Bot, ArrowLeft, CheckCircle, Loader } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import axios from "axios";
import { supabase } from '../config/supabase';
import { startGoogleOAuth } from "../utils/googleAuth";

const Login = () => {
  const [authMode, setAuthMode] = useState('LOGIN'); // 'LOGIN' | 'FORGOT_PASSWORD' | 'RESET_PASSWORD'
  const [showPassword, setShowPassword] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [isRecoverySessionReady, setIsRecoverySessionReady] = useState(false);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: ''
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState(null); // Used for success/error generic messages

  const navigate = useNavigate();

  // Listen for Password Recovery events from Supabase
  useEffect(() => {
    const syncRecoverySession = async () => {
      const hash = window.location.hash;
      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = hash ? new URLSearchParams(hash.replace('#', '')) : new URLSearchParams();
      const isRecoveryLink =
        hashParams.get('type') === 'recovery' || searchParams.get('type') === 'recovery';

      if (!isRecoveryLink) {
        return;
      }

      setAuthMode('RESET_PASSWORD');
      setFormMessage(null);

      try {
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');
        const authCode = searchParams.get('code');

        if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });

          if (error) throw error;
        } else if (authCode) {
          const { error } = await supabase.auth.exchangeCodeForSession(authCode);
          if (error) throw error;
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          throw new Error('Recovery session could not be restored from the reset link.');
        }

        setIsRecoverySessionReady(true);

        if (window.location.hash || searchParams.get('code')) {
          window.history.replaceState({}, document.title, '/login?type=recovery');
        }
      } catch (err) {
        setFormMessage({
          type: 'error',
          text:
            err.message ||
            'Reset link is invalid or expired. Please request a new password reset email.',
        });
        setIsRecoverySessionReady(false);
      }
    };

    void syncRecoverySession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setAuthMode('RESET_PASSWORD');
        setIsRecoverySessionReady(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: '' }));
    setFormMessage(null);
  };

  const handleGoogleSignIn = async () => {
    try {
      const { error } = await startGoogleOAuth();
      if (error) {
        alert("Sign in error: " + error.message);
      }
    } catch {
      alert("Failed to initiate Google sign in");
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!formData.email) newErrors.email = 'Email is required';
    if (!formData.password) newErrors.password = 'Password is required';

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      setIsSubmitting(true);
      try {
        const res = await axios.post("http://localhost:5000/api/auth/login", {
          email: formData.email,
          password: formData.password
        });

        const session = res.data.session;
        const role = res.data.role || "user";

        // store token
        if (!session?.access_token || !session?.refresh_token) {
          throw new Error("Login succeeded but session tokens were missing.");
        }

        await supabase.auth.setSession({
          access_token: session.access_token,
          refresh_token: session.refresh_token,
        });

        localStorage.setItem("supabase_access_token", session.access_token);
        localStorage.setItem("user_role", role);

        if (session.provider_token) {
          localStorage.setItem("google_provider_token", session.provider_token);
        }

        // 🔥 redirect based on role
        if (role === "super_admin" || role === "admin") {
          navigate("/admin-dashboard");
        } else {
          navigate("/dashboard");
        }
      } catch (err) {
        setFormMessage({
          type: 'error',
          text: err.response?.data?.error || err.message || "Invalid login credentials. Please try again."
        });
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleForgotPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email) {
      setErrors({ email: 'Email is required to request a reset' });
      return;
    }

    setIsSubmitting(true);
    setFormMessage(null);

    try {
      const redirectTo = `${window.location.origin}/login?type=recovery`;
      const { error } = await supabase.auth.resetPasswordForEmail(formData.email, {
        redirectTo,
      });

      if (error) throw error;
      setResetEmailSent(true);
      setFormMessage({
        type: 'success',
        text: 'Recovery email sent. If it does not arrive, check your Supabase email template settings and redirect URL allow list.'
      });
    } catch (err) {
      const message = err.message || 'Failed to send reset link. Please try again.';
      const enrichedMessage = message.toLowerCase().includes('redirect')
        ? `${message} Check the Supabase redirect URL allow list for this app origin.`
        : message;
      setFormMessage({ type: 'error', text: enrichedMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!formData.password) {
      setErrors({ password: 'Password is required' });
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setErrors({ confirmPassword: 'Passwords do not match' });
      return;
    }

    setIsSubmitting(true);
    setFormMessage(null);

    try {
      if (!isRecoverySessionReady) {
        throw new Error('Reset link is invalid or expired. Please request a new password reset email.');
      }

      const { error } = await supabase.auth.updateUser({
        password: formData.password
      });

      if (error) throw error;

      setFormMessage({ type: 'success', text: 'Password successfully updated! Redirecting to login...' });
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (err) {
      setFormMessage({ type: 'error', text: err.message || 'Failed to update password. Session might have expired.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Render components based on authMode
  const renderFormContent = () => {
    if (authMode === 'RESET_PASSWORD') {
      return (
        <div className="flex-1 w-full transition-all duration-300">
          <div className="mb-8">
            <h3 className="text-[1.75rem] font-bold text-gray-800 mb-2 tracking-tight">Set New Password</h3>
            <p className="text-gray-500 text-sm">Please set a new, strong password below.</p>
          </div>

          {formMessage && (
            <div className={`p-4 mb-6 rounded-xl flex items-center gap-3 ${formMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
              {formMessage.type === 'success' ? <CheckCircle size={20} /> : <span className="text-sm">⚠️</span>}
              <span className="font-medium text-sm">{formMessage.text}</span>
            </div>
          )}

          <form onSubmit={handleResetPasswordSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5 ml-1">New Password</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock size={18} className="text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className={`block w-full pl-11 pr-12 py-3 bg-white/70 border ${errors.password ? 'border-red-300 focus:ring-red-500' : 'border-gray-200 focus:border-indigo-400 focus:ring-indigo-400'} rounded-xl text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-all duration-200 shadow-sm`}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p className="mt-1 ml-1 text-xs text-red-500">{errors.password}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5 ml-1">Confirm New Password</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock size={18} className="text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className={`block w-full pl-11 pr-12 py-3 bg-white/70 border ${errors.confirmPassword ? 'border-red-300 focus:ring-red-500' : 'border-gray-200 focus:border-indigo-400 focus:ring-indigo-400'} rounded-xl text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-all duration-200 shadow-sm`}
                  placeholder="••••••••"
                />
              </div>
              {errors.confirmPassword && <p className="mt-1 ml-1 text-xs text-red-500">{errors.confirmPassword}</p>}
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={isSubmitting || !isRecoverySessionReady}
                className="w-full flex justify-center items-center py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none transition-all disabled:opacity-70"
              >
                {isSubmitting ? <Loader className="w-5 h-5 animate-spin" /> : isRecoverySessionReady ? 'Update Password' : 'Preparing Reset Link...'}
              </button>
            </div>
          </form>
        </div>
      );
    }

    if (authMode === 'FORGOT_PASSWORD') {
      return (
        <div className="flex-1 w-full transition-all duration-300">
          <div className="mb-8">
            <h3 className="text-[1.75rem] font-bold text-gray-800 mb-2 tracking-tight">Forgot Password?</h3>
            <p className="text-gray-500 text-sm">
              {resetEmailSent
                ? "Check your email for the recovery link!"
                : "Enter your email address to receive a password reset link."}
            </p>
          </div>

          {formMessage && (
            <div className={`p-4 mb-6 rounded-xl flex items-center gap-3 ${formMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
              <span className="font-medium text-sm">{formMessage.text}</span>
            </div>
          )}

          {resetEmailSent ? (
            <div className="bg-emerald-50 text-emerald-600 p-4 rounded-xl border border-emerald-100 flex items-center justify-center gap-3 mb-6">
              <CheckCircle size={20} />
              <span className="font-medium text-sm">Recovery email sent successfully</span>
            </div>
          ) : (
            <form onSubmit={handleForgotPasswordSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5 ml-1">Email Address</label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Mail size={18} className="text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                  </div>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className={`block w-full pl-11 pr-4 py-3 bg-white/70 border ${errors.email ? 'border-red-300 focus:ring-red-500' : 'border-gray-200 focus:border-indigo-400 focus:ring-indigo-400'} rounded-xl text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-all duration-200 shadow-sm`}
                    placeholder="name@company.com"
                  />
                </div>
                {errors.email && <p className="mt-1 ml-1 text-xs text-red-500">{errors.email}</p>}
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex justify-center py-3.5 px-4 rounded-xl shadow-md text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-all disabled:opacity-70"
                >
                  {isSubmitting ? <Loader className="w-5 h-5 animate-spin" /> : 'Send Reset Link'}
                </button>
              </div>
            </form>
          )}

          <div className="mt-6 flex items-center justify-center gap-2">
            <button
              onClick={() => { setAuthMode('LOGIN'); setFormMessage(null); setResetEmailSent(false); setErrors({}); }}
              className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-indigo-600 transition-colors"
            >
              <ArrowLeft size={16} /> Back to Login
            </button>
          </div>
        </div>
      );
    }

    // Default LOGIN Mode
    return (
      <div className="flex-1 w-full transition-all duration-300">
        <div className="mb-8">
          <h3 className="text-[1.75rem] font-bold text-gray-800 mb-2 tracking-tight">Sign In</h3>
          <p className="text-gray-500 text-sm">Welcome back! Please enter your details.</p>
        </div>

        {formMessage && (
          <div className={`p-3 mb-6 rounded-xl flex items-start gap-2 shadow-sm ${formMessage.type === 'error' ? 'bg-red-50 border-red-100 text-red-600' : 'bg-emerald-50 border-emerald-100 text-emerald-600'}`}>
            <span className="mt-0.5">⚠️</span>
            <span className="leading-tight font-medium text-sm">{formMessage.text}</span>
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="space-y-5">
          {/* Email Address */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5 ml-1">Email Address</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Mail size={18} className="text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
              </div>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className={`block w-full pl-11 pr-4 py-3 bg-white/70 border ${errors.email ? 'border-red-300 focus:ring-red-500' : 'border-gray-200 focus:border-indigo-400 focus:ring-indigo-400'} rounded-xl text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-all duration-200 shadow-sm`}
                placeholder="name@company.com"
              />
            </div>
            {errors.email && <p className="mt-1 ml-1 text-xs text-red-500">{errors.email}</p>}
          </div>

          {/* Password */}
          <div>
            <div className="flex justify-between items-center mb-1.5 ml-1">
              <label className="block text-sm font-medium text-gray-700">Password</label>
              <button 
                type="button" 
                onClick={() => { setAuthMode('FORGOT_PASSWORD'); setFormMessage(null); setErrors({}); }} 
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 transition-colors"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Lock size={18} className="text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                className={`block w-full pl-11 pr-12 py-3 bg-white/70 border ${errors.password ? 'border-red-300 focus:ring-red-500' : 'border-gray-200 focus:border-indigo-400 focus:ring-indigo-400'} rounded-xl text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-all duration-200 shadow-sm`}
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && <p className="mt-1 ml-1 text-xs text-red-500">{errors.password}</p>}
          </div>

          {/* Submit Button */}
          <div className="pt-4">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-md shadow-indigo-200 text-sm font-semibold text-white bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transform transition-all active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100"
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </div>
        </form>

        {/* Divider */}
        <div className="mt-8 mb-6 relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200/80"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-transparent backdrop-blur-3xl text-gray-500 italic">Or continue with</span>
          </div>
        </div>

        {/* Social Sign Up */}
        <div>
          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 border border-gray-200/80 rounded-xl shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all hover:shadow-md"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25C22.56 11.47 22.49 10.72 22.36 10H12V14.26H17.92C17.66 15.63 16.88 16.79 15.71 17.57V20.34H19.27C21.35 18.42 22.56 15.58 22.56 12.25Z" fill="#4285F4" />
              <path d="M12 23C14.97 23 17.46 22.02 19.27 20.34L15.71 17.57C14.73 18.23 13.48 18.63 12 18.63C9.13 18.63 6.7 16.69 5.8 14.08H2.13V16.94C3.95 20.55 7.68 23 12 23Z" fill="#34A853" />
              <path d="M5.8 14.08C5.57 13.4 5.44 12.72 5.44 12C5.44 11.28 5.57 10.6 5.8 9.92V7.06H2.13C1.38 8.56 0.95 10.23 0.95 12C0.95 13.77 1.38 15.44 2.13 16.94L5.8 14.08Z" fill="#FBBC05" />
              <path d="M12 5.38C13.62 5.38 15.06 5.93 16.2 7.02L19.35 3.87C17.45 2.1 14.96 1 12 1C7.68 1 3.95 3.45 2.13 7.06L5.8 9.92C6.7 7.31 9.13 5.38 12 5.38Z" fill="#EA4335" />
            </svg>
            Sign in with Google
          </button>
        </div>

        <div className="mt-8 text-center text-sm">
          <p className="text-gray-600">
            Don't have an account?{' '}
            <Link to="/signup" className="font-semibold text-indigo-600 hover:text-indigo-500 transition-colors hover:underline">
              Sign Up
            </Link>
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center p-6 bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 relative overflow-hidden">
      {/* Background decoration elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-[80px] opacity-50 -top-20 -left-20 animate-blob"></div>
        <div className="absolute w-96 h-96 bg-pink-200 rounded-full mix-blend-multiply filter blur-[80px] opacity-50 top-1/4 -right-10 animate-blob animation-delay-2000"></div>
        <div className="absolute w-96 h-96 bg-indigo-200 rounded-full mix-blend-multiply filter blur-[80px] opacity-50 -bottom-20 left-1/3 animate-blob animation-delay-4000"></div>
      </div>

      {/* Main Card */}
      <div className="max-w-[1000px] w-full bg-white/80 backdrop-blur-xl rounded-3xl shadow-[0_8px_40px_rgb(0,0,0,0.06)] overflow-hidden border border-white/60 flex flex-col md:flex-row relative z-10 transition-all">
        {/* Left Side - Illustration */}
        <div className="hidden md:flex md:w-1/2 bg-gradient-to-br from-indigo-100/40 to-pink-100/40 p-12 flex-col justify-between relative border-r border-white/50">
          <div className="w-full relative z-10">
            <div className="flex items-center gap-2 mb-8">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                <Bot size={22} />
              </div>
              <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">MailMind AI</span>
            </div>
            <h2 className="text-4xl font-extrabold text-gray-800 leading-[1.15] mb-5 tracking-tight drop-shadow-sm">
              Welcome Back <br />
            </h2>
            <p className="text-gray-600 text-[1.05rem] leading-relaxed mb-8 max-w-sm">
              Log in to continue organizing, automating, and mastering your email workflow like a pro.
            </p>
          </div>

          <div className="relative w-full max-w-sm mt-auto mx-auto -mb-6 transition-transform hover:-translate-y-2 duration-700 ease-out flex-1 flex items-end">
            <img
              src="/ai_email_illustration.png"
              alt="AI Email Automation"
              className="w-full h-auto object-contain drop-shadow-2xl rounded-2xl"
              onError={(e) => e.target.style.display = 'none'}
            />
          </div>
        </div>

        {/* Right Side - Form */}
        <div className="w-full md:w-1/2 p-8 sm:p-10 lg:p-12 bg-white/50 relative flex flex-col justify-center">
          {renderFormContent()}
        </div>
      </div>
    </div>
  );
};

export default Login;
