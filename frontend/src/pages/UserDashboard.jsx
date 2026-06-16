import React, { useState, useEffect } from 'react';
import { supabase } from '../config/supabase';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { User, Key, Activity, Send, LogOut, Loader2, AlertCircle, CheckCircle2, Trash2, PieChart, BarChart3, Database, Fingerprint, Clock, Zap, RefreshCw, Check, FileDown, Calendar, Smile, X } from 'lucide-react';
import { API_BASE_URL } from '../config/api';

const UserDashboard = () => {
  const [profile, setProfile] = useState(null);
  const [userMetadata, setUserMetadata] = useState(null);
  const [apiKeyData, setApiKeyData] = useState(null);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [aiActivity, setAiActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isRequesting, setIsRequesting] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: '' });

  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const navigate = useNavigate();
  const fetchUserData = async () => {
    try {
      setLoading(true);
      setError('');

      const { data: { session }, error: authError } = await supabase.auth.getSession();

      if (authError && authError.message.includes('lock')) {
        console.warn("Session lock error, retrying...", authError);
      }

      const user = session?.user;
      if (!user) {
        navigate('/login');
        return;
      }

      setUserMetadata(user.user_metadata);

      // Fetch Profile
      let { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (!profileData) {
        const { data: newProfile } = await supabase.from('profiles').insert([{
          id: user.id,
          name: user.user_metadata?.full_name || 'MailMind User',
          role: 'user',
          status: 'active'
        }]).select().single();
        profileData = newProfile;
      }

      if (profileData) {
        if (profileData.role === 'admin' || profileData.role === 'super_admin') {
          // Block admins from accessing the user dashboard
          navigate('/');
          return;
        }
        setProfile(profileData);
      }

      // Fetch API Key
      const { data: keyData } = await supabase
        .from('api_keys')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .limit(1)
        .maybeSingle();

      if (keyData) {
        setApiKeyData(keyData);
      } else {
        // If they don't have a key, ensure the modal stays open or shows up
        setShowApiKeyModal(true);
      }

      // Fetch pending API requests
      const { data: reqData } = await supabase
        .from('api_key_requests')
        .select('*')
        .eq('user_id', user.id)
        .order('requested_at', { ascending: false });

      if (reqData) setPendingRequests(reqData);

      // Fetch ALL AI Outputs
      const { data: activityData } = await supabase
        .from('ai_outputs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (activityData) setAiActivity(activityData);

    } catch (err) {
      console.error(err);
      setError('Failed to load dashboard data. ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserData();

    const hasSeenPopup = sessionStorage.getItem("hasSeenApiPopup");
    if (!hasSeenPopup) {
      setShowApiKeyModal(true);
      sessionStorage.setItem("hasSeenApiPopup", "true");
    }
  }, [navigate]);

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: '' }), 4000);
  };

  const handleRequestApiKey = async (e) => {
    e.preventDefault();
    try {
      setIsRequesting(true);
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) throw new Error("Not logged in");

      const response = await axios.post(
        `${API_BASE_URL}/api-keys/request`,
        {},
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );

      const newReq = response.data?.data;
      if (!newReq) {
        throw new Error('API key request was created, but no request details were returned.');
      }

      setPendingRequests(prev => [newReq, ...prev]);
      showToast('API Key requested successfully. Please wait for admin approval.', 'success');
    } catch (err) {
      console.error(err);
      showToast(err.response?.data?.error || err.message || 'Failed to submit API key request', 'error');
    } finally {
      setIsRequesting(false);
    }
  };

  const handleDeleteActivity = async (id) => {
    if (!window.confirm("Are you sure you want to delete this AI log?")) return;
    try {
      const { error } = await supabase.from('ai_outputs').delete().eq('id', id);
      if (error) throw error;

      setAiActivity(prev => prev.filter(item => item.id !== id));
      showToast("Activity deleted successfully.");
    } catch (err) {
      showToast(err.message || "Failed to delete activity", "error");
    }
  };

  const getFeatureName = (activity) => {
    let feature = activity.feature_name || activity.feature_type || '';
    let textToMatch = '';

    if (!feature || feature.toLowerCase() === 'other') {
      textToMatch = (activity.prompt || '').toLowerCase();
    } else {
      textToMatch = feature.toLowerCase();
    }

    if (textToMatch.includes('translate')) return 'Email Translation';
    if (textToMatch.includes('extract')) return 'Task Extraction';
    if (textToMatch.includes('sentiment')) return 'Sentiment Analysis';

    return feature === 'other' ? 'Custom AI Action' : feature.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatIST = (dateString, includeTime = true) => {
    if (!dateString) return '';
    let dateToParse = dateString;
    if (!dateString.endsWith('Z') && !dateString.includes('+')) {
      dateToParse += 'Z';
    }
    const date = new Date(dateToParse);
    if (includeTime) {
      return date.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
    }
    return date.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' });
  };

  const renderFormattedDataForPDF = (dataStr) => {
    if (!dataStr) return '<p>No output text generated.</p>';
    try {
      const parsed = JSON.parse(dataStr);
      if (typeof parsed === 'object' && parsed !== null) {
        if (Array.isArray(parsed)) {
          let html = '<div style="display:flex; flex-direction:column; margin-bottom:10px;">';
          parsed.forEach(item => {
            if (typeof item === 'object' && item !== null) {
              if (item.task_title || item.task_description) {
                html += `<div style="border-left:4px solid #4f46e5; padding-left: 15px; margin-bottom:20px;">`;
                html += `<h4 style="margin: 0 0 5px 0; color: #1e293b;">${item.task_title || 'Task'}</h4>`;
                html += `<p style="margin: 0 0 5px 0; color: #334155;">${item.task_description || ''}</p>`;
                html += `<p style="margin: 0; font-size: 13px; color: #64748b;"><strong>Priority:</strong> ${item.priority || 'N/A'} &nbsp;|&nbsp; <strong>Deadline:</strong> ${item.deadline || 'N/A'}</p>`;
                html += `</div>`;
              } else {
                html += `<pre style="background: #f1f5f9; padding:10px; border-radius:5px;">${JSON.stringify(item, null, 2)}</pre>`;
              }
            } else {
              html += `<p>${String(item)}</p>`;
            }
          });
          html += '</div>';
          return html;
        } else {
          if (parsed.translation) {
            return `<p style="font-size: 15px; line-height: 1.6; color: #334155;">${parsed.translation}</p>`;
          }
          let html = '<ul style="list-style:none; padding:0; color: #334155;">';
          Object.entries(parsed).forEach(([k, v]) => {
            if (k === 'subjectSuggestions' && Array.isArray(v)) {
              html += `<li style="margin-bottom:15px;"><strong>Subject Suggestions:</strong><ul style="margin-top:5px; padding-left:20px;">${v.map(s => `<li>${s}</li>`).join('')}</ul></li>`;
            } else if (typeof v === 'object' && v !== null && v.subject && v.body) {
              html += `<li style="margin-bottom:20px;"><strong style="color:#4f46e5; font-size:16px; text-transform:capitalize;">${k} Draft</strong>
              <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:5px; padding:15px; margin-top:8px;">
                <p style="margin:0 0 10px 0;"><strong>Subject:</strong> ${v.subject}</p>
                <p style="margin:0; white-space:pre-wrap;">${v.body}</p>
              </div></li>`;
            } else {
              html += `<li style="margin-bottom:8px;"><strong>${k}:</strong> ${typeof v === 'object' ? JSON.stringify(v) : String(v)}</li>`;
            }
          });
          html += '</ul>';
          return html;
        }
      }
      return `<p style="color: #334155; line-height: 1.6;">${String(parsed).replace(/</g, "&lt;")}</p>`;
    } catch {
      return `<p style="color: #334155; line-height: 1.6;">${String(dataStr).replace(/</g, "&lt;")}</p>`;
    }
  };

  const handleDownloadPdf = (activity) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return showToast("Pop-ups block print window", "error");

    printWindow.document.write(`
      <html>
        <head>
          <title>AI Log Export</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 40px; line-height: 1.6; color: #0f172a; max-width: 800px; margin: 0 auto; }
            h1 { color: #4f46e5; margin-bottom: 5px; font-size: 24px; }
            .meta { color: #64748b; font-size: 14px; margin-bottom: 30px; border-bottom: 2px solid #e2e8f0; padding-bottom: 15px; }
            h3 { color: #0f172a; margin-top: 35px; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; font-size: 18px; }
            pre { background-color: #f8fafc; padding: 20px; border-radius: 8px; white-space: pre-wrap; font-size: 14px; border: 1px solid #e2e8f0; color: #334155; }
            .output-box { border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; background: #fff; margin-top: 15px; }
          </style>
        </head>
        <body>
          <h1>AI Action: ${getFeatureName(activity)}</h1>
          <div class="meta">
            <p style="margin: 5px 0;"><strong>Log Date (IST):</strong> ${formatIST(activity.created_at)}</p>
            <p style="margin: 5px 0;"><strong>Tokens Consumed:</strong> ${activity.tokens_used}</p>
          </div>
          
          <h3>Origin Request (Input)</h3>
          <pre>${activity.prompt ? String(activity.prompt).replace(/</g, "&lt;") : 'No input text captured.'}</pre>
          
          <h3>Structured Payload (Output)</h3>
          <div class="output-box">
             ${renderFormattedDataForPDF(activity.response)}
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    // Allow styles to load before print
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 250);
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } finally {
      localStorage.removeItem("google_provider_token");
      localStorage.removeItem("supabase_access_token");
      localStorage.removeItem("user_role");
      navigate('/login');
    }
  };

  const renderFormattedData = (dataStr) => {
    if (!dataStr) return <span className="text-gray-400 italic">No output</span>;
    try {
      const parsed = typeof dataStr === 'string' ? JSON.parse(dataStr) : dataStr;
      
      const renderEmailCard = (title, subject, body) => (
        <div key={title} className="flex flex-col border border-slate-200 rounded-xl overflow-hidden mb-4 shadow-sm bg-white">
          <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
            <span className="font-bold text-indigo-700 capitalize text-sm flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500"></span> {title}
            </span>
          </div>
          <div className="p-5">
            {subject && (
              <div className="text-sm font-semibold text-slate-800 mb-3 pb-3 border-b border-slate-100 flex items-start gap-2">
                <span className="text-slate-400 text-xs uppercase tracking-wider mt-0.5">Subject:</span> 
                <span className="flex-1">{subject}</span>
              </div>
            )}
            <div className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {body}
            </div>
          </div>
        </div>
      );

      if (typeof parsed === 'object' && parsed !== null) {
        // Handle task extraction array
        if (Array.isArray(parsed)) {
          return (
            <div className="space-y-4">
              {parsed.map((item, idx) => {
                if (typeof item === 'object' && item !== null) {
                  if (item.task_title || item.task_description) {
                    const isHigh = item.priority?.toLowerCase() === 'high' || item.priority?.toLowerCase() === 'urgent';
                    const isMedium = item.priority?.toLowerCase() === 'medium';
                    const badgeColor = isHigh ? 'bg-red-50 text-red-700 border border-red-200' : isMedium ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-green-50 text-green-700 border border-green-200';
                    return (
                      <div key={idx} className="bg-white border border-slate-200 rounded-xl p-4 relative shadow-sm hover:shadow-md transition-shadow">
                        {item.priority && <div className={`absolute top-4 right-4 text-[0.65rem] font-bold px-2.5 py-1 rounded-sm uppercase tracking-wider ${badgeColor}`}>{item.priority}</div>}
                        <h5 className="font-bold text-slate-800 text-[1.05rem] mb-1.5 pr-16">{item.task_title || 'Untitled Task'}</h5>
                        {item.task_description && <p className="text-[0.9rem] text-slate-600 mb-3 leading-relaxed">{item.task_description}</p>}
                        <div className="flex flex-wrap gap-3 mt-3 pt-3 border-t border-slate-50">
                          {item.deadline && <span className="flex items-center gap-1.5 font-bold text-slate-500 bg-slate-50 px-2.5 py-1 rounded text-xs"><Calendar className="w-3.5 h-3.5 text-blue-500" /> {item.deadline}</span>}
                          {item.sender_intent && <span className="flex items-center gap-1.5 font-bold text-slate-500 bg-slate-50 px-2.5 py-1 rounded text-xs"><Smile className="w-3.5 h-3.5 text-indigo-500" /> {item.sender_intent}</span>}
                        </div>
                      </div>
                    )
                  }
                  return (
                    <div key={idx} className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm space-y-2">
                      {Object.entries(item).map(([k, v]) => (
                        <div key={k} className="flex flex-col border-b border-slate-50 pb-2 last:border-0 last:pb-0">
                          <span className="text-[0.75rem] font-bold text-slate-400 uppercase tracking-wider mb-0.5">{k.replace(/_/g, ' ')}</span>
                          <span className="text-slate-700 text-sm font-medium">{typeof v === 'object' ? JSON.stringify(v) : String(v)}</span>
                        </div>
                      ))}
                    </div>
                  );
                }
                return <div key={idx} className="text-slate-700 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-sm font-medium">{String(item)}</div>;
              })}
            </div>
          );
        }

        // Email Drafts
        if (parsed.formal || parsed.friendly || parsed.concise || (parsed.subject && parsed.body)) {
          return (
            <div className="space-y-4">
              {parsed.subject && parsed.body && renderEmailCard('Generated Email', parsed.subject, parsed.body)}
              
              {parsed.formal && typeof parsed.formal === 'object' && renderEmailCard('Final Composed Mail', parsed.formal.subject, parsed.formal.body)}
              {!parsed.formal && parsed.friendly && typeof parsed.friendly === 'object' && renderEmailCard('Final Composed Mail', parsed.friendly.subject, parsed.friendly.body)}
              {!parsed.formal && !parsed.friendly && parsed.concise && typeof parsed.concise === 'object' && renderEmailCard('Final Composed Mail', parsed.concise.subject, parsed.concise.body)}
              
              {parsed.formal && typeof parsed.formal === 'string' && renderEmailCard('Final Composed Mail', null, parsed.formal)}
              {!parsed.formal && parsed.friendly && typeof parsed.friendly === 'string' && renderEmailCard('Final Composed Mail', null, parsed.friendly)}
              {!parsed.formal && !parsed.friendly && parsed.concise && typeof parsed.concise === 'string' && renderEmailCard('Final Composed Mail', null, parsed.concise)}
            </div>
          );
        }

        // General Object Fallback
        return (
          <div className="space-y-3">
            {Object.entries(parsed).map(([key, value]) => (
              <div key={key} className="flex flex-col border-b border-gray-100 pb-2 last:border-0 last:pb-0">
                <span className="font-semibold text-slate-800 capitalize mb-1">{key.replace(/_/g, ' ')}:</span>
                <span className="text-slate-600 bg-slate-50/50 p-2 rounded border border-slate-100">
                  {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
                </span>
              </div>
            ))}
          </div>
        );
      }
      return <span className="text-slate-700 leading-relaxed">{String(parsed)}</span>;
    } catch {
      return <span className="text-slate-700 leading-relaxed">{dataStr}</span>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600" />
          <p className="text-slate-500 font-medium animate-pulse">Loading workspace...</p>
        </div>
      </div>
    );
  }

  // Calculate Analytics & Fallbacks first so we can use total_tokens
  const analyticsData = aiActivity.reduce((acc, curr) => {
    const type = getFeatureName(curr);
    acc[type] = (acc[type] || 0) + 1;
    acc['total_tokens'] = (acc['total_tokens'] || 0) + (curr.tokens_used || 0);
    return acc;
  }, {});

  // Token Calculations
  const tokenLimit = apiKeyData?.token_limit || 0;
  // Use analytics total if token table tokens_used is 0 due to out of sync updates
  const tokensUsed = analyticsData.total_tokens || apiKeyData?.tokens_used || 0;
  const remainingTokens = Math.max(0, tokenLimit - tokensUsed);
  const usagePercentage = tokenLimit > 0 ? Math.min((tokensUsed / tokenLimit) * 100, 100) : 0;
  const isDangerZone = usagePercentage > 90;

  // Profile fields extraction
  const displayName = userMetadata?.full_name || profile?.name || 'User';
  const avatarUrl = userMetadata?.avatar_url || userMetadata?.picture;
  const email = userMetadata?.email;

  const totalGenerations = aiActivity.length;
  const maxUsage = Object.keys(analyticsData).reduce((max, key) => key !== 'total_tokens' ? Math.max(max, analyticsData[key]) : max, 1);

  return (
    <div className="min-h-screen w-full flex flex-col bg-slate-50 text-slate-800 font-sans selection:bg-blue-100 mb-0">

      {/* Toast Notification */}
      {toast.show && (
        <div className={`fixed top-6 right-6 p-4 rounded-xl shadow-xl flex items-center gap-3 z-50 animate-in slide-in-from-right-4 transition-all border outline outline-4 outline-white/50 backdrop-blur-md ${toast.type === 'error' ? 'bg-red-500 text-white border-red-600' : 'bg-slate-900 text-white border-slate-700'}`}>
          {toast.type === 'error' ? <AlertCircle className="w-5 h-5 text-red-200" /> : <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          <p className="font-semibold tracking-wide">{toast.message}</p>
        </div>
      )}

      {/* Main Content Area - Fullscreen layout */}
      <div className="flex-1 w-full h-full flex flex-col xl:flex-row">

        {/* Left Panel: Profile & Analytics Overview */}
        <div className="w-full xl:w-[420px] 2xl:w-[480px] bg-white border-r border-slate-200 flex flex-col shrink-0">

          {/* Header Profile Section */}
          <div className="p-8 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white">
            <div className="flex justify-between items-start mb-6">
              <div className="w-20 h-20 bg-slate-100 rounded-2xl p-1 shadow-sm border border-slate-200">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Profile" className="w-full h-full rounded-xl object-cover" />
                ) : (
                  <div className="w-full h-full rounded-xl bg-gradient-to-tr from-blue-100 to-indigo-100 flex items-center justify-center">
                    <User className="w-8 h-8 text-blue-500" />
                  </div>
                )}
              </div>
              <button
                onClick={handleLogout}
                className="p-2 border border-slate-200 hover:bg-red-50 hover:border-red-200 hover:text-red-600 text-slate-500 rounded-lg transition-colors group"
                title="Sign Out"
              >
                <LogOut className="w-5 h-5 group-hover:scale-105 transition-transform" />
              </button>
            </div>

            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {displayName}
            </h1>
            <div className="flex flex-col gap-1 mt-2">
              {email && <p className="text-slate-500 text-sm">{email}</p>}
              <div className="flex items-center gap-2 mt-1">
                <span className="px-2.5 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded-md uppercase tracking-wider">
                  {profile?.role || 'user'}
                </span>
                <span className="px-2.5 py-1 bg-emerald-50 text-emerald-600 text-xs font-bold rounded-md uppercase tracking-wider flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div> Active
                </span>
              </div>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="text-xs font-medium">{error}</p>
              </div>
            )}
          </div>

          <div className="p-8 flex-1 overflow-y-auto space-y-8">

            {/* API Access Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-slate-800">
                <Key className="w-5 h-5 text-blue-500" />
                <h2 className="text-lg font-bold">API Access Control</h2>
              </div>

              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200">
                <div className="flex justify-between items-end mb-3">
                  <div className="w-full text-center">
                    <p className="text-sm font-semibold text-slate-500 mb-1 uppercase tracking-wider">Total Tokens Consumed</p>
                    <span className="text-3xl font-black text-slate-900 leading-none">{tokensUsed.toLocaleString()}</span>
                  </div>
                </div>

                {apiKeyData ? (
                  <div className="flex items-center justify-between text-xs font-medium mt-4 pt-4 border-t border-slate-200">
                    <span className="text-emerald-600 flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Key Active</span>
                    <span className="text-slate-400">Limit: {tokenLimit.toLocaleString()}</span>
                  </div>
                ) : (
                  <div className="text-xs font-medium text-amber-600 mt-4 pt-4 border-t border-slate-200 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> No active key found
                  </div>
                )}
              </div>

              {/* Request Button */}
              <div className="flex flex-col gap-3">
                <button
                  onClick={handleRequestApiKey}
                  disabled={isRequesting}
                  className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-70 text-white font-semibold rounded-xl transition-all shadow-md shadow-slate-900/20 active:scale-[0.98] flex justify-center items-center gap-2"
                >
                  {isRequesting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Fingerprint className="w-5 h-5" />}
                  Request New API Key
                </button>
                <div className="bg-blue-50/50 border border-blue-100 rounded-lg p-3 text-center">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    AI features require an active API key. Need help?
                    <button onClick={() => setShowApiKeyModal(true)} className="text-blue-600 font-bold ml-1 hover:underline">Learn more.</button>
                  </p>
                </div>
              </div>

              {/* Pending Requests Context */}
              {pendingRequests.length > 0 && (
                <div className="space-y-2 mt-4 text-sm font-medium">
                  <h3 className="text-slate-500 uppercase tracking-wider text-xs">Recent Requests</h3>
                  {pendingRequests.slice(0, 3).map(req => (
                    <div key={req.id} className="flex justify-between items-center p-3 rounded-lg bg-white border border-slate-100 text-slate-600">
                      <span className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded">
                        <Clock className="w-3.5 h-3.5" /> {req.status}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatIST(req.requested_at, false)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Analytics Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-slate-800">
                <BarChart3 className="w-5 h-5 text-indigo-500" />
                <h2 className="text-lg font-bold">Performance Analytics</h2>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                {totalGenerations === 0 ? (
                  <div className="text-center text-slate-400 py-6">
                    <PieChart className="w-10 h-10 mx-auto mb-3 opacity-20" />
                    <p className="text-sm font-medium">No analytical data available.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {Object.keys(analyticsData).filter(k => k !== 'total_tokens').map((key) => {
                      const count = analyticsData[key];
                      const widthPercent = Math.max((count / maxUsage) * 100, 5);
                      return (
                        <div key={key}>
                          <div className="flex justify-between text-xs font-bold text-slate-600 mb-1.5 capitalize">
                            <span>{key.replace(/_/g, ' ')}</span>
                            <span className="bg-slate-100 px-2 rounded-md">{count} instances</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-indigo-500"
                              style={{ width: `${widthPercent}%` }}
                            ></div>
                          </div>
                        </div>
                      )
                    })}

                    <div className="pt-5 border-t border-slate-100 mt-4 flex justify-between items-center">
                      <span className="text-sm font-bold text-slate-600 flex items-center gap-2">
                        <Zap className="w-4 h-4 text-amber-500" /> Computation Volume
                      </span>
                      <span className="text-lg font-black text-slate-900">
                        {analyticsData.total_tokens?.toLocaleString() || 0}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel: Data Workspace */}
        <div className="flex-1 flex flex-col h-full bg-slate-50/50">

          <div className="p-8 border-b border-slate-200 shrink-0 bg-white">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
                  <Database className="w-6 h-6 text-blue-600" /> System Workspace Logs
                </h2>
                <p className="text-slate-500 mt-1 text-sm font-medium">Detailed inspection of AI model interactions and output structures.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={fetchUserData}
                  className="bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 px-3 py-2 rounded-xl shadow-sm flex items-center gap-2 transition-colors mr-2 active:scale-95"
                  title="Refresh AI logs manually"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <span className="bg-blue-50 text-blue-700 text-sm font-bold px-4 py-2 rounded-full border border-blue-100 shadow-sm flex flex-col items-center gap-2 sm:flex-row">
                  {aiActivity.length} Processed Entries
                </span>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6">
            {aiActivity.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center max-w-md mx-auto">
                <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-100 mb-6">
                  <Activity className="w-10 h-10 text-slate-300" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">Workspace Empty</h3>
                <p className="text-slate-500 text-sm leading-relaxed">System logs will appear here. Engage with the AI functionalities on the primary mail dashboard to populate activity records.</p>
              </div>
            ) : (
              aiActivity.map((activity) => (
                <div key={activity.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
                  {/* Card Header */}
                  <div className="bg-slate-50/80 p-4 sm:px-6 border-b border-slate-100 flex flex-wrap justify-between items-center gap-4">
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1.5 bg-indigo-50 text-indigo-700 text-xs font-black rounded-md uppercase tracking-wider shadow-sm border border-indigo-100">
                        {getFeatureName(activity)}
                      </span>
                      <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {formatIST(activity.created_at)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-xs font-bold text-slate-600 bg-white px-3 py-1.5 rounded-md border border-slate-200 shadow-sm flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-amber-500" />
                        {activity.tokens_used} tokens utilized
                      </div>
                      <button
                        onClick={() => handleDownloadPdf(activity)}
                        className="p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-500 rounded-md transition-colors"
                        title="Download Log as PDF"
                      >
                        <FileDown className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteActivity(activity.id)}
                        className="p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 rounded-md transition-colors"
                        title="Remove interaction trace"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Card Body - Input/Output */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
                    {/* Source Input */}
                    <div className="p-4 sm:p-6 bg-white">
                      <h4 className="text-xs font-black text-slate-400 mb-4 uppercase tracking-wider flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                        Origin Request
                      </h4>
                      {activity.prompt ? (
                        <div className="text-sm text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 whitespace-pre-wrap leading-relaxed max-h-[300px] overflow-y-auto">
                          {activity.prompt}
                        </div>
                      ) : (
                        <p className="text-slate-400 text-sm italic">No input data captured.</p>
                      )}
                    </div>

                    {/* Formatted Output */}
                    <div className="p-4 sm:p-6 bg-slate-50/30">
                      <h4 className="text-xs font-black text-blue-500 mb-4 uppercase tracking-wider flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                        Structured Payload
                      </h4>
                      <div className="text-sm bg-white p-4 rounded-xl border border-blue-100/50 shadow-sm max-h-[300px] overflow-y-auto">
                        {renderFormattedData(activity.response)}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* API Key Explanation Modal */}
      {showApiKeyModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-center relative">
              <button
                onClick={() => setShowApiKeyModal(false)}
                className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3 border border-white/30 shadow-inner">
                <Key className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-black text-white tracking-tight">Unlock AI Features</h3>
            </div>
            <div className="p-6 space-y-4 text-sm text-slate-600">
              <p className="leading-relaxed">
                Welcome to <strong>MailMind</strong>! To use powerful AI tools like Smart Email Generation, Translation, and Task Extraction, you need an <strong>API Key</strong>.
              </p>
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-3">
                <div className="flex gap-3 items-start">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold shrink-0 text-xs mt-0.5">1</div>
                  <p>Click the <strong>Request New API Key</strong> button on your dashboard.</p>
                </div>
                <div className="flex gap-3 items-start">
                  <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold shrink-0 text-xs mt-0.5">2</div>
                  <p>Your administrator will approve your request and assign a token limit to your account.</p>
                </div>
                <div className="flex gap-3 items-start">
                  <div className="w-6 h-6 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center font-bold shrink-0 text-xs mt-0.5">3</div>
                  <p>Once approved, your key becomes <strong>Active</strong> and you can start using AI instantly!</p>
                </div>
              </div>
              <p className="text-xs text-center text-slate-400 font-medium pt-2">
                Every AI action consumes tokens. You can track your usage here.
              </p>
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-between items-center gap-3">
              <button
                onClick={() => setShowApiKeyModal(false)}
                className="px-4 py-2.5 bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold rounded-xl transition-colors shadow-sm"
              >
                Maybe Later
              </button>
              <button
                onClick={(e) => {
                  setShowApiKeyModal(false);
                  handleRequestApiKey(e);
                }}
                disabled={isRequesting}
                className="flex-1 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors shadow-sm flex justify-center items-center gap-2"
              >
                {isRequesting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Fingerprint className="w-5 h-5" />}
                Request Key Now
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default UserDashboard;

