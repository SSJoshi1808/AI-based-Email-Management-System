import React, { useState } from 'react';
import { User, Mail, Lock, Eye, EyeOff, Bot } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from "axios";
import { startGoogleOAuth } from "../utils/googleAuth";

const SignUp = () => {
  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState(null);
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false
  });

  const [errors, setErrors] = useState({});

  const getFriendlySignupError = (message = '') => {
    const normalized = String(message).toLowerCase();

    if (
      normalized.includes('weak_password') ||
      normalized.includes('password should') ||
      normalized.includes('password is too weak')
    ) {
      return 'Password is too weak. Use at least 6 characters with a mix of letters, numbers, or symbols.';
    }

    if (normalized.includes('user already registered')) {
      return 'This email is already registered. Please log in instead.';
    }

    return message || 'Sign up failed. Please try again.';
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    setErrors(prev => ({ ...prev, [name]: '' }));
    setFormMessage(null);
  };

  const handleCodeChange = (index, value) => {
    if (isNaN(value)) return; // Only allow numbers
    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    // Auto focus next input
    if (value !== '' && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  const handleCodeKeyDown = (index, e) => {
    // Delete auto moves back
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      if (prevInput) prevInput.focus();
    }
  };

  const handleVerify = async () => {
    const otpString = code.join('');
    if (otpString.length !== 6) {
      alert("Please enter a 6-digit code");
      return;
    }

    try {
      const res = await axios.post("http://localhost:5000/api/auth/verify", {
        email: formData.email,
        code: otpString
      });
      alert(res.data.message || "Verification successful!");
      // Redirect to login upon successful verification
      window.location.href = "/login";
    } catch (err) {
      alert(err.response?.data?.error || "Invalid verification code");
    }
  };

  const handleGoogleSignUp = async () => {
    try {
      const { error } = await startGoogleOAuth();
      if (error) {
        alert("Sign in error: " + error.message);
      }
    } catch {
      alert("Failed to initiate Google sign in");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!formData.fullName) newErrors.fullName = 'Full Name is required';
    if (!formData.email) newErrors.email = 'Email is required';
    if (!formData.password) newErrors.password = 'Password is required';
    if (formData.password && formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters long';
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    if (!formData.agreeTerms) newErrors.agreeTerms = 'You must agree to the terms';

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      setIsSubmitting(true);
      try {
        const res = await axios.post("http://localhost:5000/api/auth/signup", {
          email: formData.email,
          password: formData.password,
          name: formData.fullName,
        });

        alert(res.data.message);
        setStep(2);

      } catch (err) {
        const friendlyError = getFriendlySignupError(
          err.response?.data?.error || err.message
        );

        if (friendlyError.toLowerCase().includes('password')) {
          setErrors(prev => ({ ...prev, password: friendlyError }));
        } else if (friendlyError.toLowerCase().includes('email')) {
          setErrors(prev => ({ ...prev, email: friendlyError }));
        } else {
          setFormMessage({ type: 'error', text: friendlyError });
        }
      } finally {
        setIsSubmitting(false);
      }
    }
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
              Smarter Inbox, <br /> Better Work.
            </h2>
            <p className="text-gray-600 text-[1.05rem] leading-relaxed mb-8 max-w-sm">
              Join thousands of professionals saving hours each week with AI-powered email management and automation.
            </p>
          </div>

          <div className="relative w-full max-w-sm mt-auto mx-auto -mb-6 transition-transform hover:-translate-y-2 duration-700 ease-out flex-1 flex items-end">
            <img
              src="/ai_email_illustration.png"
              alt="AI Email Automation"
              className="w-full h-auto object-contain drop-shadow-2xl rounded-2xl"
            />
          </div>
        </div>

        {/* Right Side - Form */}
        <div className="w-full md:w-1/2 p-8 sm:p-10 lg:p-12 bg-white/50 relative flex flex-col justify-center">
          {step === 1 ? (
            <div className="flex-1 w-full transition-all duration-300">
              <div className="mb-8">
                <h3 className="text-[1.75rem] font-bold text-gray-800 mb-2 tracking-tight">Get Started</h3>
                <p className="text-gray-500 text-sm">Create an account to power up your inbox.</p>
              </div>

              {formMessage && (
                <div className="mb-4 rounded-xl border border-red-100 bg-red-50 p-3 text-sm font-medium text-red-600">
                  {formMessage.text}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">

                {/* Full Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5 ml-1">Full Name</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <User size={18} className="text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                    </div>
                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      className={`block w-full pl-11 pr-4 py-3 bg-white/70 border ${errors.fullName ? 'border-red-300 focus:ring-red-500' : 'border-gray-200 focus:border-indigo-400 focus:ring-indigo-400'} rounded-xl text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-all duration-200 shadow-sm`}
                      placeholder="John Doe"
                    />
                  </div>
                  {errors.fullName && <p className="mt-1 ml-1 text-xs text-red-500">{errors.fullName}</p>}
                </div>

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
                  <label className="block text-sm font-medium text-gray-700 mb-1.5 ml-1">Password</label>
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
                  {!errors.password && (
                    <p className="mt-1 ml-1 text-xs text-gray-400">Use at least 6 characters.</p>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5 ml-1">Confirm Password</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Lock size={18} className="text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                    </div>
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      className={`block w-full pl-11 pr-12 py-3 bg-white/70 border ${errors.confirmPassword ? 'border-red-300 focus:ring-red-500' : 'border-gray-200 focus:border-indigo-400 focus:ring-indigo-400'} rounded-xl text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-all duration-200 shadow-sm`}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {errors.confirmPassword && <p className="mt-1 ml-1 text-xs text-red-500">{errors.confirmPassword}</p>}
                </div>

                {/* Terms and Conditions */}
                <div className="flex items-start mt-4 ml-1">
                  <div className="flex items-center h-5">
                    <input
                      id="terms"
                      name="agreeTerms"
                      type="checkbox"
                      checked={formData.agreeTerms}
                      onChange={handleChange}
                      className="w-4 h-4 bg-white border-gray-300 rounded text-indigo-600 focus:ring-indigo-500 focus:ring-2 cursor-pointer transition-colors"
                    />
                  </div>
                  <div className="ml-3 text-sm">
                    <label htmlFor="terms" className="font-medium text-gray-600 cursor-pointer select-none">
                      I agree to the <a href="#" className="text-indigo-600 hover:text-indigo-500 transition-colors">Terms</a> and <a href="#" className="text-indigo-600 hover:text-indigo-500 transition-colors">Privacy Policy</a>.
                    </label>
                  </div>
                </div>
                {errors.agreeTerms && <p className="mt-0 ml-1 text-xs text-red-500">{errors.agreeTerms}</p>}

                {/* Submit Button */}
                <div className="pt-3">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full flex justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-md shadow-indigo-200 text-sm font-semibold text-white bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transform transition-all active:scale-[0.98]"
                  >
                    {isSubmitting ? 'Creating Account...' : 'Create Account'}
                  </button>
                </div>
              </form>

              {/* Divider */}
              <div className="mt-7 mb-6 relative">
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
                  onClick={handleGoogleSignUp}
                  className="w-full flex items-center justify-center gap-3 py-3 px-4 border border-gray-200/80 rounded-xl shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all hover:shadow-md"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22.56 12.25C22.56 11.47 22.49 10.72 22.36 10H12V14.26H17.92C17.66 15.63 16.88 16.79 15.71 17.57V20.34H19.27C21.35 18.42 22.56 15.58 22.56 12.25Z" fill="#4285F4" />
                    <path d="M12 23C14.97 23 17.46 22.02 19.27 20.34L15.71 17.57C14.73 18.23 13.48 18.63 12 18.63C9.13 18.63 6.7 16.69 5.8 14.08H2.13V16.94C3.95 20.55 7.68 23 12 23Z" fill="#34A853" />
                    <path d="M5.8 14.08C5.57 13.4 5.44 12.72 5.44 12C5.44 11.28 5.57 10.6 5.8 9.92V7.06H2.13C1.38 8.56 0.95 10.23 0.95 12C0.95 13.77 1.38 15.44 2.13 16.94L5.8 14.08Z" fill="#FBBC05" />
                    <path d="M12 5.38C13.62 5.38 15.06 5.93 16.2 7.02L19.35 3.87C17.45 2.1 14.96 1 12 1C7.68 1 3.95 3.45 2.13 7.06L5.8 9.92C6.7 7.31 9.13 5.38 12 5.38Z" fill="#EA4335" />
                  </svg>
                  Sign up with Google
                </button>
              </div>

              <div className="mt-7 text-center text-sm">
                <p className="text-gray-600">
                  Already have an account?{' '}
                  <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-500 transition-colors hover:underline">
                    Sign In
                  </Link>
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center py-10 w-full transition-all duration-300">
              <div className="w-24 h-24 bg-gradient-to-tr from-indigo-100 to-purple-100 rounded-full flex items-center justify-center mb-8 shadow-inner border border-white">
                <Mail size={40} className="text-indigo-600 drop-shadow-sm" />
              </div>
              <h3 className="text-[1.75rem] font-bold text-gray-800 mb-3 tracking-tight">Verify your email</h3>
              <p className="text-gray-500 text-[1.05rem] mb-10 max-w-sm leading-relaxed">
                We've sent a 6-digit verification code to <br />
                <span className="font-semibold text-gray-800">{formData.email || "your email address"}</span>. Please enter it below.
              </p>

              {/* Code Input */}
              <div className="flex gap-2 sm:gap-3 mb-10 justify-center w-full max-w-sm">
                {code.map((digit, index) => (
                  <input
                    key={index}
                    id={`otp-${index}`}
                    type="text"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleCodeChange(index, e.target.value)}
                    onKeyDown={(e) => handleCodeKeyDown(index, e)}
                    className="w-10 h-12 sm:w-12 sm:h-14 text-center text-xl font-bold bg-white border border-gray-200 rounded-xl text-gray-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all shadow-sm"
                    placeholder="-"
                  />
                ))}
              </div>

              <button
                onClick={handleVerify}
                className="w-full max-w-sm flex items-center justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-md shadow-indigo-200 text-sm font-semibold text-white bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transform transition-all active:scale-[0.98]"
              >
                Verify Code
              </button>

              <div className="mt-8 text-sm font-medium text-gray-500">
                Didn't receive the code?{' '}
                <button className="text-indigo-600 hover:text-indigo-500 transition-colors py-1 hover:underline">
                  Resend now
                </button>
              </div>

              <button
                onClick={() => setStep(1)}
                className="mt-6 text-sm font-medium text-gray-400 hover:text-gray-600 transition-colors hover:underline"
              >
                ← Back to sign up
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SignUp;
