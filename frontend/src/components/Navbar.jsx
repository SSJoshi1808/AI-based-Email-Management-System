import React, { useState, useEffect } from 'react';
import { Mail } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { HashLink } from 'react-router-hash-link';
import { supabase } from '../config/supabase';

const Navbar = () => {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user || null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
    } finally {
      localStorage.removeItem("google_provider_token");
      localStorage.removeItem("supabase_access_token");
      localStorage.removeItem("user_role");
      setUser(null);
      navigate('/login');
    }
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <Link to="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="w-10 h-10 bg-[var(--color-primary)] rounded-xl flex items-center justify-center text-white shadow-md">
                <Mail size={24} />
              </div>
              <span className="font-bold text-xl tracking-tight">MailMind</span>
            </div>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-8">
            <Link to="/" className="text-gray-600 hover:text-[var(--color-primary)] font-medium transition-colors">Home</Link>
            {user && (
              <>
                <Link to="/dashboard" className="text-gray-600 hover:text-[var(--color-primary)] font-medium transition-colors">Dashboard</Link>
                <Link to="/profile" className="text-gray-600 hover:text-[var(--color-primary)] font-medium transition-colors">Profile</Link>
              </>
            )}
            <HashLink smooth to="/#features" className="text-gray-600 hover:text-[var(--color-primary)] font-medium transition-colors">Features</HashLink>
          </div>

          {/* Auth Buttons */}
          <div className="flex items-center gap-4">
            {!user ? (
              <>
                <Link to="/login">
                  <button className="hidden md:block px-5 py-2.5 text-gray-600 font-medium hover:text-gray-900 transition-colors">
                    Login
                  </button>
                </Link>
                <Link to="/signup">
                  <button className="px-5 py-2.5 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-medium rounded-full shadow-md shadow-red-200 transition-all active:scale-95">
                    Sign Up
                  </button>
                </Link>
              </>
            ) : (
                <button 
                  onClick={handleSignOut}
                  className="px-5 py-2.5 text-gray-600 font-medium hover:text-red-500 transition-colors hidden md:block"
                >
                  Sign Out
                </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
