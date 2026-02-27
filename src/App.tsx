import React, { useState } from 'react';
import { Search, BarChart3, Users, Eye, Activity, MessageCircle, ExternalLink, AlertCircle } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

interface ChannelData {
  username: string;
  title: string;
  description: string;
  photoUrl: string;
  counters: Record<string, string>;
  analytics: {
    postsAnalyzed: number;
    totalViews: number;
    avgViews: number;
    engagementRate: string;
  };
  recentPosts: {
    text: string;
    views: number;
    date: string;
    link: string;
  }[];
}

export default function App() {
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ChannelData | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;

    setLoading(true);
    setError(null);
    setData(null);

    try {
      let cleanUsername = username.trim();
      // Remove http(s)://
      cleanUsername = cleanUsername.replace(/^https?:\/\//, '');
      // Remove domain
      cleanUsername = cleanUsername.replace(/^(www\.)?(t\.me|telegram\.me)\//, '');
      // Remove s/ prefix if present
      cleanUsername = cleanUsername.replace(/^s\//, '');
      // Remove @ symbol
      cleanUsername = cleanUsername.replace(/^@/, '');
      // Remove any trailing paths (like specific post IDs) or query params
      cleanUsername = cleanUsername.split('/')[0].split('?')[0];

      if (!cleanUsername) {
        throw new Error('Please enter a valid Telegram username or link.');
      }

      const response = await fetch(`/api/channel/${cleanUsername}`);
      
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to fetch channel data');
      }

      const result = await response.json();
      setData(result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const chartData = data?.recentPosts.map((post, index) => ({
    name: `Post ${data.recentPosts.length - index}`,
    views: post.views,
    date: format(parseISO(post.date), 'MMM d, HH:mm'),
  })).reverse() || [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center text-white">
              <BarChart3 size={20} />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800">TeleStats</h1>
          </div>
          
          <form onSubmit={handleSearch} className="flex-1 max-w-md ml-8">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-slate-400" />
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-xl leading-5 bg-slate-50 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition-all"
                placeholder="Enter channel username (e.g. @telegram)"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
              />
            </div>
          </form>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome State */}
        {!data && !loading && !error && (
          <div className="text-center py-20">
            <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <BarChart3 className="h-10 w-10 text-blue-500" />
            </div>
            <h2 className="text-3xl font-bold text-slate-900 mb-4 tracking-tight">Telegram Channel Analytics</h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Get real-time statistics, engagement rates, and view history for any public Telegram channel. No API keys required.
            </p>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
            <p className="text-slate-500 font-medium animate-pulse">Analyzing channel data...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center max-w-2xl mx-auto mt-8">
            <AlertCircle className="h-10 w-10 text-red-500 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-red-800 mb-2">Analysis Failed</h3>
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* Dashboard */}
        {data && !loading && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            
            {/* Top Row: Channel Info & Quick Stats */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Channel Profile Card */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 lg:col-span-1">
                <div className="flex items-start gap-4 mb-4">
                  {data.photoUrl ? (
                    <img src={data.photoUrl} alt={data.title} className="w-16 h-16 rounded-full object-cover border border-slate-100" />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                      <Users size={24} />
                    </div>
                  )}
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 leading-tight">{data.title}</h2>
                    <a href={`https://t.me/${data.username}`} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:text-blue-600 font-medium text-sm flex items-center gap-1 mt-1">
                      @{data.username} <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
                
                <p className="text-slate-600 text-sm mb-6 line-clamp-4 leading-relaxed">
                  {data.description || 'No description provided.'}
                </p>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Subscribers</p>
                    <p className="text-2xl font-bold text-slate-900">{data.counters['subscribers'] || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Photos</p>
                    <p className="text-2xl font-bold text-slate-900">{data.counters['photos'] || '0'}</p>
                  </div>
                </div>
              </div>

              {/* Analytics Summary Cards */}
              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-center">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                      <Eye size={20} />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Avg Views</h3>
                  </div>
                  <p className="text-4xl font-bold text-slate-900">{formatNumber(data.analytics.avgViews)}</p>
                  <p className="text-xs text-slate-400 mt-2">Per recent post</p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-center">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                      <Activity size={20} />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Engagement</h3>
                  </div>
                  <p className="text-4xl font-bold text-slate-900">{data.analytics.engagementRate}%</p>
                  <p className="text-xs text-slate-400 mt-2">ER based on subscribers</p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-center">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                      <MessageCircle size={20} />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Analyzed</h3>
                  </div>
                  <p className="text-4xl font-bold text-slate-900">{data.analytics.postsAnalyzed}</p>
                  <p className="text-xs text-slate-400 mt-2">Recent posts</p>
                </div>
              </div>
            </div>

            {/* Chart Section */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <h3 className="text-lg font-bold text-slate-900 mb-6">Views Over Time (Recent Posts)</h3>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis 
                      dataKey="date" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      dy={10}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      tickFormatter={(value) => formatNumber(value)}
                      dx={-10}
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      formatter={(value: number) => [formatNumber(value), 'Views']}
                      labelStyle={{ color: '#64748b', marginBottom: '4px' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="views" 
                      stroke="#3b82f6" 
                      strokeWidth={3}
                      dot={{ r: 4, fill: '#3b82f6', strokeWidth: 2, stroke: '#fff' }}
                      activeDot={{ r: 6, fill: '#2563eb', strokeWidth: 0 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Posts List */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50">
                <h3 className="text-lg font-bold text-slate-900">Recent Posts</h3>
              </div>
              <div className="divide-y divide-slate-100">
                {data.recentPosts.map((post, i) => (
                  <div key={i} className="p-6 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row gap-4 justify-between items-start">
                    <div className="flex-1">
                      <p className="text-slate-800 text-sm leading-relaxed mb-2">
                        {post.text || <span className="text-slate-400 italic">Media post (no text)</span>}
                      </p>
                      <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
                        <span className="flex items-center gap-1">
                          <Eye size={14} /> {formatNumber(post.views)}
                        </span>
                        <span>{format(parseISO(post.date), 'MMM d, yyyy • HH:mm')}</span>
                      </div>
                    </div>
                    <a 
                      href={post.link} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="shrink-0 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                    >
                      View Post <ExternalLink size={14} />
                    </a>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}
