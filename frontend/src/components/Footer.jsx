import React from 'react';
import { Mail } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-white border-t border-gray-100 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-4 gap-8 mb-12">
          <div className="md:col-span-1 border-r border-gray-100 pr-4 hidden md:block">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-[var(--color-primary)] rounded-lg flex items-center justify-center text-white">
                <Mail size={16} />
              </div>
              <span className="font-bold text-lg">MailMind</span>
            </div>
            <p className="text-gray-500 text-sm">
              Making email management simple, smart, and secure for everyone.
            </p>
            <p className="text-gray-500 text-sm">
              NDQube Technology Pvt Ltd.
            </p>
          </div>

          <div className="md:col-span-3 flex justify-between flex-wrap gap-8">
            <div>
              <h4 className="font-bold text-gray-900 mb-4">Product</h4>
              <ul className="space-y-3">
                <li><a href="#" className="text-gray-500 hover:text-[var(--color-primary)] transition-colors">Features</a></li>
                <li><a href="#" className="text-gray-500 hover:text-[var(--color-primary)] transition-colors">Pricing</a></li>
                <li><a href="#" className="text-gray-500 hover:text-[var(--color-primary)] transition-colors">Integrations</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-gray-900 mb-4">Company</h4>
              <ul className="space-y-3">
                <li><a href="#" className="text-gray-500 hover:text-[var(--color-primary)] transition-colors">About</a></li>
                <li><a href="#" className="text-gray-500 hover:text-[var(--color-primary)] transition-colors">Blog</a></li>
                <li><a href="#" className="text-gray-500 hover:text-[var(--color-primary)] transition-colors">Careers</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-gray-900 mb-4">Support</h4>
              <ul className="space-y-3">
                <li><a href="#" className="text-gray-500 hover:text-[var(--color-primary)] transition-colors">Help Center</a></li>
                <li><a href="#" className="text-gray-500 hover:text-[var(--color-primary)] transition-colors">Contact</a></li>
                <li><a href="#" className="text-gray-500 hover:text-[var(--color-primary)] transition-colors">Privacy Policy</a></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-100 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-gray-400 text-sm">
            &copy; {new Date().getFullYear()} MailMind Inc. All rights reserved.
          </p>
          <div className="flex gap-4">
            <a href="#" className="text-gray-400 hover:text-gray-900"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg></a>
            <a href="#" className="text-gray-400 hover:text-gray-900"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" /></svg></a>
            <a href="#" className="text-gray-400 hover:text-gray-900"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></svg></a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
