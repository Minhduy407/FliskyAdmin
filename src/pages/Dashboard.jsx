import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import StatsCard from '../components/StatsCard';
import { Users, MessageSquare, TrendingUp, BarChart2, FileText } from 'lucide-react';
import { AreaChart, Area, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

export default function Dashboard() {
  const [stats, setStats] = useState({ users: 0, messages: 0, posts: 0 });
  const [userTrend, setUserTrend] = useState([]); 
  const [postsTrend, setPostsTrend] = useState([]); 
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    
    try {
      // 1. Lấy tổng số liệu
      const [u, msg, p] = await Promise.all([
        supabase.from('user_profiles').select('*', { count: 'exact', head: true }),
        supabase.from('messages').select('*', { count: 'exact', head: true }),
        supabase.from('posts').select('*', { count: 'exact', head: true }),
      ]);
      
      const currentStats = { 
        users: u.count || 0, 
        messages: msg.count || 0,
        posts: p.count || 0 
      };
      setStats(currentStats);

      // 2. Xử lý dữ liệu User Growth (Người dùng mới theo ngày)
      let calculatedUserTrend = [];
      const { data: usersData } = await supabase
        .from('user_profiles')
        .select('created_at')
        .order('created_at', { ascending: true });

      if (usersData && usersData.length > 0) {
        const userTrendMap = {};
        usersData.forEach(user => {
          const date = new Date(user.created_at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
          userTrendMap[date] = (userTrendMap[date] || 0) + 1;
        });

        calculatedUserTrend = Object.keys(userTrendMap).map(date => ({
          date,
          count: userTrendMap[date]
        })).slice(-7); // Lấy 7 ngày gần nhất
        
        setUserTrend(calculatedUserTrend);
      }

      // 3. Xử lý dữ liệu Bài viết theo ngày
      let calculatedPostsTrend = [];
      const { data: postsData } = await supabase
        .from('posts')
        .select('created_at')
        .order('created_at', { ascending: true });

      if (postsData && postsData.length > 0) {
        const trendMap = {};
        postsData.forEach(post => {
          const date = new Date(post.created_at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
          trendMap[date] = (trendMap[date] || 0) + 1;
        });

        calculatedPostsTrend = Object.keys(trendMap).map(date => ({
          date,
          count: trendMap[date]
        })).slice(-7); 
        
        setPostsTrend(calculatedPostsTrend);
      }

    } catch (err) {
      console.error("Lỗi tải dữ liệu Dashboard:", err);
    } finally {
      setLoading(false);
    }
  }

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  return (
    <div className="space-y-6 p-1">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-slate-800">Tổng quan hệ thống</h2>
        <button 
          onClick={fetchData}
          className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-all text-sm font-medium shadow-sm"
        >
          Làm mới dữ liệu
        </button>
      </div>
      
      {/* Cards Thống kê */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatsCard title="Người dùng" value={stats.users} icon={Users} color="bg-blue-500" />
        <StatsCard title="Bài viết" value={stats.posts} icon={FileText} color="bg-pink-500" />
        <StatsCard title="Tin nhắn" value={stats.messages} icon={MessageSquare} color="bg-purple-500" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Biểu đồ 1: Người dùng mới (Area Chart) */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col min-w-0">
          <h3 className="text-lg font-bold text-slate-700 mb-4 flex items-center gap-2">
            <TrendingUp size={20} className="text-slate-500"/> Người dùng mới
          </h3>
          <div style={{ width: '100%', height: 300 }}>
            {userTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={userTrend} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} allowDecimals={false} />
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                  <Area type="monotone" dataKey="count" stroke="#3b82f6" fillOpacity={1} fill="url(#colorUsers)" name="Users" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 text-center">
                <p>Chưa có dữ liệu người dùng</p>
              </div>
            )}
          </div>
        </div>

        {/* Biểu đồ 2: Xu hướng bài đăng (Bar Chart) */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col min-w-0">
          <h3 className="text-lg font-bold text-slate-700 mb-4 flex items-center gap-2">
            <BarChart2 size={20} className="text-slate-500"/> Bài đăng mới (Gần đây)
          </h3>
          <div style={{ width: '100%', height: 300 }}>
            {postsTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={postsTrend} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} allowDecimals={false} />
                  <Tooltip 
                    cursor={{fill: '#f9fafb'}}
                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                  />
                  <Bar dataKey="count" name="Số bài viết" fill="#ec4899" radius={[4, 4, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400">
                Chưa có bài viết nào
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}