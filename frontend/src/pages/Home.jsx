import React, { useState } from 'react';
import { 
  ArrowRight, 
  CheckCircle2, 
  Inbox, 
  LayoutDashboard, 
  Settings,
  Mail,
  Search,
  Sparkles,
  Bot,
  BrainCircuit,
  Clock,
  Globe2,
  ListTodo,
  Shield,
  Play,
  X
} from 'lucide-react';
import { Link } from 'react-router-dom';

const Home = () => {
  const [showVideo, setShowVideo] = useState(false);

  return (
    <>
      {/* 2. Hero Section */}
      <section id="home" className="pt-24 pb-32 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="lg:grid lg:grid-cols-12 lg:gap-16 items-center">
            <div className="lg:col-span-6 text-center lg:text-left mb-16 lg:mb-0">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--color-secondary)]/20 text-[var(--color-primary)] text-sm font-semibold mb-6">
                <Sparkles size={16} />
                Now Powered by OpenAI
              </div>
              <h1 className="text-5xl lg:text-6xl font-extrabold text-gray-900 leading-tight mb-6">
                AI-Powered Smart <br/><span className="text-[var(--color-primary)]">Email Management</span>
              </h1>
              <p className="text-lg text-gray-600 mb-10 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Connect your Gmail to securely read, summarize, translate, and respond to your emails using advanced NLP models. Let AI extract tasks and analyze sentiments for you.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Link to="/login">
                  <button className="px-8 py-4 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-semibold rounded-full shadow-lg shadow-red-200 transition-all flex items-center justify-center gap-2 group w-full sm:w-auto">
                    Continue with Gmail
                    <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                </Link>
                <button 
                  onClick={() => setShowVideo(true)}
                  className="px-8 py-4 bg-white border-2 border-gray-200 hover:border-[var(--color-secondary)] text-gray-700 font-semibold rounded-full shadow-sm transition-all w-full sm:w-auto flex items-center justify-center gap-2"
                >
                  <Play size={20} className="text-[var(--color-primary)] fill-[var(--color-primary)] opacity-80" />
                  View Demo
                </button>
              </div>
              <div className="mt-8 flex items-center justify-center lg:justify-start gap-4 text-sm font-medium text-gray-500">
                <span className="flex items-center gap-1.5"><CheckCircle2 size={16} className="text-green-500" /> Secure OAuth 2.0</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 size={16} className="text-green-500" /> Privacy First</span>
              </div>
            </div>

            {/* Hero Image/Illustration Space */}
            <div className="lg:col-span-6 relative">
              <div className="absolute inset-0 bg-gradient-to-tr from-[var(--color-secondary)]/30 to-[var(--color-primary)]/20 rounded-3xl transform rotate-3 scale-105 -z-10"></div>
              <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100 p-2">
                <div className="bg-gray-50 rounded-2xl p-4 sm:p-6 aspect-[4/3] flex flex-col relative overflow-hidden">
                  
                  {/* Floating AI badge */}
                  <div className="absolute top-8 right-8 bg-white shadow-xl rounded-2xl p-3 flex items-center gap-3 z-20 animate-bounce" style={{animationDuration: '3s'}}>
                    <div className="bg-[var(--color-secondary)]/30 p-2 rounded-xl text-[var(--color-primary)]">
                      <Bot size={20} />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-800">AI Summary Generated</div>
                      <div className="text-[10px] text-gray-500">Subject: Project Scope Meeting</div>
                    </div>
                  </div>

                  {/* Dashboard wireframe */}
                  <div className="flex items-center gap-3 mb-6 relative z-10">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-red-400"></div>
                      <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                      <div className="w-3 h-3 rounded-full bg-green-400"></div>
                    </div>
                    <div className="h-4 w-48 bg-gray-200 rounded-full"></div>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-6 flex-1 relative z-10">
                    <div className="col-span-1 border-r border-gray-200 pr-4 space-y-4 hidden sm:block">
                      <div className="h-8 w-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] rounded-lg flex items-center px-3 gap-2"><Inbox size={16} /> <div className="h-2 w-16 bg-[var(--color-primary)]/50 rounded"></div></div>
                      <div className="h-8 w-full bg-gray-100 rounded-lg flex items-center px-3 gap-2"><Mail size={16} className="text-gray-400" /> <div className="h-2 w-12 bg-gray-300 rounded"></div></div>
                      <div className="h-8 w-full bg-gray-100 rounded-lg flex items-center px-3 gap-2"><Settings size={16} className="text-gray-400" /> <div className="h-2 w-14 bg-gray-300 rounded"></div></div>
                    </div>
                    <div className="col-span-4 sm:col-span-3 space-y-3">
                      <div className="h-10 w-full bg-white border border-gray-200 rounded-lg flex items-center px-4 shadow-sm mb-4"><Search size={16} className="text-gray-300 mr-2" /><div className="h-2 w-24 bg-gray-200 rounded"></div></div>
                      
                      {/* Email items with AI badges */}
                      <div className="h-20 w-full bg-white border-l-4 border-[var(--color-primary)] rounded-r-xl shadow-sm flex items-center p-3 gap-3">
                        <div className="w-10 h-10 rounded-full bg-[var(--color-secondary)]/30 flex-shrink-0 flex items-center justify-center text-[var(--color-primary)]"><Bot size={18} /></div>
                        <div className="flex-1 space-y-2">
                          <div className="flex justify-between">
                            <div className="h-3 w-32 bg-gray-800 rounded"></div>
                            <div className="h-3 w-16 bg-green-100 rounded"></div> {/* Sentiment Badge */}
                          </div>
                          <div className="h-2 w-full bg-gray-300 rounded"></div>
                          <div className="h-2 w-3/4 bg-[var(--color-primary)]/30 rounded"></div> {/* AI summary line */}
                        </div>
                      </div>

                      {[1,2,3].map(i => (
                        <div key={i} className="h-16 w-full bg-white border border-gray-100 rounded-xl shadow-sm flex items-center p-3 gap-3">
                          <div className="w-10 h-10 rounded-full bg-gray-100 flex-shrink-0"></div>
                          <div className="flex-1 space-y-2">
                            <div className="h-3 w-28 bg-gray-700 rounded"></div>
                            <div className="h-2 w-full bg-gray-200 rounded"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Features Section */}
      <section id="features" className="py-24 bg-[var(--color-section-bg)] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">Powerful AI Features</h2>
            <p className="text-lg text-gray-700">Supercharge your inbox with state-of-the-art Natural Language Processing to read, reply, and organize faster.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
            {/* Feature 1 */}
            <div className="bg-[var(--color-card-bg)] rounded-3xl p-8 shadow-lg shadow-yellow-900/5 hover:-translate-y-2 transition-transform duration-300">
              <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-[var(--color-primary)] mb-6 shadow-sm">
                <BrainCircuit size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">AI Summarization</h3>
              <p className="text-gray-700 leading-relaxed text-sm">
                Too long, didn't read? Our AI instantly extracts key points from lengthy emails to save your time.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-[var(--color-card-bg)] rounded-3xl p-8 shadow-lg shadow-yellow-900/5 hover:-translate-y-2 transition-transform duration-300">
              <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-[var(--color-primary)] mb-6 shadow-sm">
                <Globe2 size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Seamless Translation</h3>
              <p className="text-gray-700 leading-relaxed text-sm">
                Break language barriers. Instantly translate incoming emails into your preferred language with high accuracy.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-[var(--color-card-bg)] rounded-3xl p-8 shadow-lg shadow-yellow-900/5 hover:-translate-y-2 transition-transform duration-300">
              <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-[var(--color-primary)] mb-6 shadow-sm">
                <Sparkles size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Smart AI Replies</h3>
              <p className="text-gray-700 leading-relaxed text-sm">
                Generate context-aware responses or draft a completely new professional email from short prompts.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="bg-[var(--color-card-bg)] rounded-3xl p-8 shadow-lg shadow-yellow-900/5 hover:-translate-y-2 transition-transform duration-300">
              <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-[var(--color-primary)] mb-6 shadow-sm">
                <ListTodo size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Task Extraction</h3>
              <p className="text-gray-700 leading-relaxed text-sm">
                Our NLP models detect tasks, deadlines, and action items from message bodies automatically.
              </p>
            </div>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
             {/* Feature 5 */}
             <div className="bg-[var(--color-card-bg)] rounded-3xl p-8 shadow-lg shadow-yellow-900/5 flex items-center gap-6 hover:-translate-y-1 transition-transform">
              <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-[var(--color-primary)] shadow-sm shrink-0">
                <Clock size={28} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Automated Scheduling</h3>
                <p className="text-gray-700 text-sm">Draft your response now and strictly schedule it to send later automatically using advanced chron-jobs.</p>
              </div>
            </div>

             {/* Feature 6 */}
             <div className="bg-[var(--color-card-bg)] rounded-3xl p-8 shadow-lg shadow-yellow-900/5 flex items-center gap-6 hover:-translate-y-1 transition-transform">
              <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-[var(--color-primary)] shadow-sm shrink-0">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Sentiment Analysis</h3>
                <p className="text-gray-700 text-sm">Instantly know if a sender is happy, neutral, or frustrated before you even read the full message.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Product Preview Section */}
      <section id="preview" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">Complete Command Center</h2>
            <p className="text-lg text-gray-600">A dedicated dashboard to fetch, organize, and interact with your Gmails seamlessly without storing sensitive data.</p>
          </div>

          <div className="relative mx-auto max-w-5xl">
            <div className="absolute inset-0 bg-gradient-to-b from-[var(--color-primary)]/10 to-transparent rounded-[2.5rem] -m-4 sm:-m-8 -z-10"></div>
            <div className="bg-white rounded-[2rem] shadow-2xl overflow-hidden border border-gray-100 flex flex-col md:flex-row aspect-video">
              
              {/* Sidebar */}
              <div className="w-56 bg-gray-50 border-r border-gray-100 p-6 hidden md:flex flex-col gap-8">
                <div className="h-8 w-32 bg-gray-200 rounded-md"></div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between px-3 py-2 bg-[var(--color-primary)]/10 rounded-lg shadow-sm text-[var(--color-primary)] font-semibold"><span>Inbox</span> <span className="bg-[var(--color-primary)] text-white text-xs px-2 py-0.5 rounded-full">New</span></div>
                  <div className="flex items-center px-3 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg">Scheduled</div>
                  <div className="flex items-center px-3 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg">Drafts</div>
                  <div className="flex items-center px-3 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg">Trash</div>
                </div>
                
                <div className="mt-auto pt-6 border-t border-gray-200 space-y-4">
                  <div className="text-xs font-bold text-gray-400 uppercase tracking-wider px-3">AI Insights</div>
                  <div className="flex items-center px-3 gap-2 text-sm text-gray-600"><ListTodo size={14}/> 5 Tasks Found</div>
                  <div className="flex items-center px-3 gap-2 text-sm text-gray-600"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg> Positive Inbox</div>
                </div>
              </div>

              {/* Email List */}
              <div className="flex-1 w-full md:w-1/3 border-r border-gray-100 flex flex-col hidden sm:flex">
                <div className="h-16 border-b border-gray-100 flex items-center px-6 bg-white justify-between">
                  <div className="font-bold text-gray-800">Primary (<span className="text-[var(--color-primary)]">2</span>)</div>
                  <Search size={16} className="text-gray-400" />
                </div>
                <div className="overflow-hidden flex-1 bg-gray-50/50">
                  <div className="p-4 border-l-4 border-[var(--color-primary)] bg-white shadow-sm mb-1">
                    <div className="flex justify-between mb-2">
                      <div className="font-bold text-sm text-gray-900">John Doe</div>
                      <div className="text-xs text-gray-400">10:42 AM</div>
                    </div>
                    <div className="text-sm font-semibold text-gray-800 mb-1 truncate">Urgent: Project Deadline Updates</div>
                    <div className="text-xs text-gray-500 line-clamp-2">Please review the attached timeline for the AI Email project. We need to ensure...</div>
                    <div className="mt-3 flex gap-2">
                       <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-semibold border border-red-200">Negative Sentiment</span>
                       <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold border border-blue-200">2 Tasks</span>
                    </div>
                  </div>
                  {[1,2].map(i => (
                    <div key={i} className="p-4 border-b border-gray-100 bg-white hover:bg-gray-50 transition-colors">
                      <div className="flex justify-between mb-2">
                        <div className="h-3 w-24 bg-gray-300 rounded"></div>
                        <div className="h-2 w-10 bg-gray-200 rounded"></div>
                      </div>
                      <div className="h-2 w-full bg-gray-200 rounded mb-1.5"></div>
                      <div className="h-2 w-3/4 bg-gray-100 rounded"></div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Email Content */}
              <div className="flex-[2] bg-white flex flex-col relative">
                {/* Header */}
                <div className="h-16 border-b border-gray-100 flex items-center px-6 gap-3">
                  <div className="w-8 h-8 rounded-full bg-[var(--color-secondary)]/40 flex items-center justify-center font-bold text-[var(--color-primary)] text-sm">JD</div>
                  <div>
                    <div className="text-sm font-bold text-gray-900">John Doe <span className="text-xs font-normal text-gray-500">&lt;john@example.com&gt;</span></div>
                    <div className="text-xs text-gray-400">To: Me</div>
                  </div>
                </div>
                
                {/* Body */}
                <div className="p-8 flex-1 overflow-y-auto">
                  <h2 className="text-xl font-bold text-gray-900 mb-6">Urgent: Project Deadline Updates</h2>
                  
                  {/* AI Summary Box */}
                  <div className="bg-[var(--color-secondary)]/10 border border-[var(--color-secondary)]/30 rounded-xl p-4 mb-6 shadow-sm">
                    <div className="flex items-center gap-2 text-[var(--color-primary)] font-bold text-sm mb-2"><Sparkles size={16} /> AI Summary</div>
                    <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
                      <li>The deadline has been moved up by 2 weeks.</li>
                      <li>Admin module requirements are expanded.</li>
                      <li>Schedule a sync meeting by Thursday.</li>
                    </ul>
                  </div>

                  <div className="space-y-4 text-sm text-gray-700 leading-relaxed">
                    <p>Hi Team,</p>
                    <p>I've just reviewed the project scope for the Email Management System. We need to accelerate the deployment. Please review the attached timeline.</p>
                    <p>Also, the client requested more capabilities in the Admin module for monitoring user statistics.</p>
                    <p>Best, <br/>John</p>
                  </div>
                </div>

                {/* Smart Reply Area */}
                <div className="p-4 border-t border-gray-100 bg-gray-50">
                  <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 px-1">Smart Replies</div>
                  <div className="flex gap-2 mb-4">
                    <button className="text-xs px-3 py-1.5 bg-white border border-gray-200 shadow-sm rounded-full text-gray-700 hover:border-[var(--color-primary)] transition-colors">Sure, I'll review it.</button>
                    <button className="text-xs px-3 py-1.5 bg-white border border-gray-200 shadow-sm rounded-full text-gray-700 hover:border-[var(--color-primary)] transition-colors">Can we schedule a call?</button>
                  </div>
                  <div className="flex gap-3">
                    <div className="flex-1 bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-400 flex items-center">Generate a reply using AI...</div>
                    <div className="px-6 py-2.5 bg-[var(--color-primary)] rounded-lg shadow-sm flex items-center justify-center text-white"><Mail size={16} /></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. How It Works Section */}
      <section id="how-it-works" className="py-24 bg-gray-50 border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">How it works</h2>
            <p className="text-lg text-gray-600">A seamless integration process allowing AI to do the heavy lifting.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-12 relative">
            {/* Connecting line for desktop */}
            <div className="hidden md:block absolute top-[60px] left-[15%] right-[15%] h-0.5 bg-[var(--color-secondary)]/40" aria-hidden="true"></div>

            {/* Step 1 */}
            <div className="relative text-center">
              <div className="w-32 h-32 mx-auto bg-white rounded-full shadow-lg border-4 border-[var(--color-secondary)] flex items-center justify-center relative z-10 mb-8 aspect-square">
                <div className="text-[var(--color-primary)] flex flex-col items-center">
                  <Shield size={32} className="mb-1" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">OAuth 2.0</span>
                </div>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">1. Secure Gmail Link</h3>
              <p className="text-gray-600 px-4 text-sm">Authenticate securely with OAuth. We use the Gmail API directly and process data instantly without saving sensitive emails to our database.</p>
            </div>

            {/* Step 2 */}
            <div className="relative text-center">
              <div className="w-32 h-32 mx-auto bg-white rounded-full shadow-lg border-4 border-[var(--color-secondary)] flex items-center justify-center relative z-10 mb-8">
                <div className="text-[var(--color-primary)] relative">
                  <BrainCircuit size={48} />
                  <Sparkles size={16} className="absolute -top-1 -right-2 text-yellow-400" />
                </div>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">2. AI Processing</h3>
              <p className="text-gray-600 px-4 text-sm">Our system leverages OpenAI to read messages, detect the emotional sentiment, extract vital tasks, and generate brief summaries.</p>
            </div>

            {/* Step 3 */}
            <div className="relative text-center">
              <div className="w-32 h-32 mx-auto bg-white rounded-full shadow-lg border-4 border-[var(--color-secondary)] flex items-center justify-center relative z-10 mb-8">
                <div className="text-[var(--color-primary)]">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                </div>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">3. Smart Automation</h3>
              <p className="text-gray-600 px-4 text-sm">Generate replies instantly via prompts or schedule your emails to be pushed autonomously precisely when you need them sent.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Call To Action Section */}
      <section className="py-24 relative overflow-hidden bg-[var(--color-primary)]">
        {/* Decorative background elements */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjIiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIi8+PC9zdmc+')] opacity-30 -z-10"></div>
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-white/10 rounded-full blur-3xl -z-10"></div>
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[var(--color-secondary)]/30 rounded-full blur-3xl -z-10"></div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-white">
          <Sparkles size={48} className="mx-auto text-[var(--color-card-bg)] mb-6 animate-pulse" />
          <h2 className="text-4xl lg:text-5xl font-extrabold mb-6 leading-tight">
            Stop sorting. Start managing.
          </h2>
          <p className="text-xl text-white/90 mb-10 max-w-2xl mx-auto leading-relaxed">
            Revolutionize your communication with automated responses, AI summaries, and sentiment tracking via Gmail API.
          </p>
          <Link to="/login">
            <button className="px-10 py-5 bg-white text-[var(--color-primary)] hover:bg-gray-50 font-bold text-lg rounded-full shadow-xl hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 flex items-center justify-center gap-2 mx-auto">
               Login with Gmail
               <ArrowRight size={20} />
            </button>
          </Link>
          
          <div className="mt-10 flex items-center justify-center gap-4 text-white/80 text-sm font-medium">
            <span className="flex items-center gap-1"><CheckCircle2 size={16} /> Free for individuals</span>
            <span className="flex items-center gap-1"><CheckCircle2 size={16} /> No credit card required</span>
          </div>
        </div>
      </section>

      {/* Video Modal */}
      {showVideo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-5xl bg-black rounded-2xl overflow-hidden shadow-2xl">
            <button 
              onClick={() => setShowVideo(false)}
              className="absolute top-4 right-4 z-10 w-10 h-10 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center transition-colors border border-white/20"
            >
              <X size={24} />
            </button>
            <div className="aspect-video w-full relative">
              <iframe 
                width="100%" 
                height="100%" 
                src="https://www.youtube.com/embed/ZK-rNEhJIDs?autoplay=1%22" 
                title="Product Demo" 
                frameBorder="0" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowFullScreen
                className="absolute inset-0"
              ></iframe>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Home;
