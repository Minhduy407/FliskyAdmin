import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { generateDashboardInsights } from '../lib/ai'; // <--- Import mới
import StatsCard from '../components/StatsCard';
import { Users, AlertTriangle, Image, MessageSquare, Sparkles, RefreshCcw } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
  const [stats, setStats] = useState({ users: 0, reports: 0, moments: 0, messages: 0 });
  const [deviceData, setDeviceData] = useState([]);
  
  // State cho AI Insight
  const [insight, setInsight] = useState('');
  const [loadingInsight, setLoadingInsight] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    // 1. Lấy số liệu
    const [u, r, m, msg] = await Promise.all([
      supabase.from('user_profiles').select('*', { count: 'exact', head: true }),
      supabase.from('reports').select('*', { count: 'exact', head: true }).is('resolved_at', null),
      supabase.from('moments').select('*', { count: 'exact', head: true }),
      supabase.from('messages').select('*', { count: 'exact', head: true }),
    ]);
    
    const currentStats = { 
      users: u.count || 0, 
      reports: r.count || 0, 
      moments: m.count || 0,
      messages: msg.count || 0 
    };
    setStats(currentStats);

    // 2. Lấy dữ liệu thiết bị
    const { data: devices } = await supabase.from('user_devices').select('platform');
    let chartData = [];
    if (devices) {
      const counts = devices.reduce((acc, curr) => {
        const platform = curr.platform || 'unknown';
        acc[platform] = (acc[platform] || 0) + 1;
        return acc;
      }, {});
      chartData = Object.keys(counts).map(key => ({ name: key.toUpperCase(), value: counts[key] }));
      setDeviceData(chartData);
    }

    // 3. Tự động gọi AI phân tích ngay khi có dữ liệu (hoặc bạn có thể làm nút bấm)
    handleGetInsight(currentStats, chartData);
  }

  // Hàm gọi AI
  const handleGetInsight = async (s, d) => {
    setLoadingInsight(true);
    const text = await generateDashboardInsights(s, d);
    setInsight(text);
    setLoadingInsight(false);
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-slate-800">Tổng quan</h2>
        <button 
          onClick={() => handleGetInsight(stats, deviceData)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all text-sm font-medium"
        >
          <RefreshCcw size={16} className={loadingInsight ? "animate-spin" : ""} />
          Làm mới phân tích
        </button>
      </div>

      {/* --- AI INSIGHT CARD (MỚI) --- */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl p-1 shadow-lg">
        <div className="bg-white rounded-lg p-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-indigo-100 rounded-full text-indigo-600 shrink-0">
              <Sparkles size={24} />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-slate-800 mb-2">Góc nhìn AI (AI Insights)</h3>
              {loadingInsight ? (
                <div className="animate-pulse space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                  <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                </div>
              ) : (
                <div className="text-slate-600 leading-relaxed text-sm md:text-base">
                  {/* Hiển thị text từ AI, có thể dùng Markdown renderer nếu muốn đẹp hơn */}
                  {insight || "Đang chờ phân tích dữ liệu..."}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* Cards thống kê cũ */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatsCard title="Users" value={stats.users} icon={Users} color="bg-blue-500" />
        <StatsCard title="Reports" value={stats.reports} icon={AlertTriangle} color="bg-red-500" />
        <StatsCard title="Moments" value={stats.moments} icon={Image} color="bg-green-500" />
        <StatsCard title="Messages" value={stats.messages} icon={MessageSquare} color="bg-purple-500" />
      </div>

      {/* Biểu đồ */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 w-full md:w-1/2">
        <h3 className="text-lg font-bold text-slate-700 mb-4">Tỷ lệ thiết bị</h3>
        <div className="h-64 w-full">
          {deviceData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={deviceData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  fill="#8884d8"
                  paddingAngle={5}
                  dataKey="value"
                >
                  {deviceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400">
              Chưa có dữ liệu thiết bị
            </div>
          )}
        </div>
      </div>
    </div>
  );
}