import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { analyzeContent } from '../lib/ai'; // Import hàm AI
import DataTable from '../components/DataTable';
import { Bot, CheckCircle, AlertOctagon, Loader2 } from 'lucide-react';

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [loadingAi, setLoadingAi] = useState(null); // ID của report đang phân tích

  useEffect(() => { fetchReports(); }, []);

  async function fetchReports() {
    const { data } = await supabase
      .from('reports')
      .select('*, reporter:user_profiles!reporter_id(username)')
      .order('created_at', { ascending: false });
    
    // Thêm trường ai_analysis local để hiển thị kết quả
    if (data) setReports(data.map(r => ({...r, ai_analysis: null})));
  }

  async function handleResolve(id) {
    await supabase.from('reports').update({ resolved_at: new Date().toISOString() }).eq('id', id);
    setReports(reports.map(r => r.id === id ? {...r, resolved_at: new Date().toISOString()} : r));
  }

  // --- HÀM GỌI AI ---
  async function handleAiCheck(report) {
    setLoadingAi(report.id);
    
    // Giả sử ta phân tích cột 'reason' (lý do báo cáo). 
    // Thực tế bạn nên query lấy thêm nội dung gốc của bài viết (caption/message) để phân tích thì chuẩn hơn.
    const textToAnalyze = report.reason; 
    
    const result = await analyzeContent(textToAnalyze);
    
    // Cập nhật kết quả vào state
    setReports(reports.map(r => 
      r.id === report.id ? { ...r, ai_analysis: result } : r
    ));
    
    setLoadingAi(null);
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6 text-slate-800">Báo cáo vi phạm & AI</h2>
      
      <DataTable headers={['Reporter', 'Đối tượng', 'Lý do', 'AI Đánh giá', 'Hành động']}>
        {reports.map(report => (
          <tr key={report.id} className="hover:bg-slate-50">
            <td className="p-4 font-medium">@{report.reporter?.username}</td>
            
            <td className="p-4 uppercase text-xs font-bold text-slate-500">
              {report.target_type} <br/> 
              <span className="font-normal normal-case">{report.target_id.slice(0,8)}...</span>
            </td>
            
            <td className="p-4 text-slate-700 max-w-xs">{report.reason}</td>
            
            {/* CỘT AI ĐÁNH GIÁ */}
            <td className="p-4">
              {report.ai_analysis ? (
                <div className={`text-xs p-2 rounded border ${
                  report.ai_analysis.isSafe 
                    ? 'bg-green-50 border-green-200 text-green-700' 
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}>
                  <div className="font-bold mb-1 flex items-center">
                    {report.ai_analysis.isSafe ? "✅ An toàn" : "⚠️ Nguy cơ"}
                    <span className="ml-auto text-[10px] opacity-70">Risk: {report.ai_analysis.riskScore}/10</span>
                  </div>
                  {report.ai_analysis.reason}
                </div>
              ) : (
                <button 
                  onClick={() => handleAiCheck(report)}
                  disabled={loadingAi === report.id}
                  className="flex items-center gap-1 px-3 py-1.5 bg-violet-100 text-violet-700 hover:bg-violet-200 rounded text-sm font-medium transition-colors disabled:opacity-50"
                >
                  {loadingAi === report.id ? <Loader2 size={16} className="animate-spin"/> : <Bot size={16} />}
                  AI Check
                </button>
              )}
            </td>

            <td className="p-4">
              {report.resolved_at 
                ? <span className="text-green-600 font-bold text-sm">Đã xong</span> 
                : (
                  <button onClick={() => handleResolve(report.id)} className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700">
                    Giải quyết
                  </button>
                )
              }
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}