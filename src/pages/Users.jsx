import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import DataTable from '../components/DataTable';
import { Ban, AlertCircle, X, Check, Clock, Loader2, Unlock } from 'lucide-react';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // State quản lý Modal
  const [selectedUser, setSelectedUser] = useState(null);
  const [modalType, setModalType] = useState(null); // 'warn' hoặc 'ban'
  
  // State dữ liệu form
  const [warnReason, setWarnReason] = useState('');
  const [banDuration, setBanDuration] = useState('7days');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getUsers();
  }, []);

  async function getUsers() {
    setLoading(true);
    // Lấy thêm trường banned_until để hiển thị trạng thái
    const { data } = await supabase
      .from('user_profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setUsers(data);
    setLoading(false);
  }

  // --- HÀM XỬ LÝ MỞ MODAL ---
  const openWarnModal = (user) => {
    setSelectedUser(user);
    setModalType('warn');
    setWarnReason(''); 
  };

  const openBanModal = (user) => {
    setSelectedUser(user);
    setModalType('ban');
    setBanDuration('7days'); 
  };

  const closeModal = () => {
    setSelectedUser(null);
    setModalType(null);
    setSubmitting(false);
  };

  // --- HÀM XỬ LÝ SUBMIT CẢNH BÁO ---
  const handleSubmitWarn = async () => {
    if (!warnReason.trim()) return alert("Vui lòng nhập nội dung cảnh báo!");
    setSubmitting(true);

    try {
      const warningData = {
        title: "Cảnh báo vi phạm",
        message: warnReason,
        timestamp: new Date().toISOString()
      };

      // [SỬA LỖI RLS] Sử dụng RPC thay vì upsert trực tiếp
      // Yêu cầu bạn đã chạy lệnh tạo function admin_send_warning trong SQL Editor
      const { error } = await supabase.rpc('admin_send_warning', {
        target_user_id: selectedUser.user_id,
        warning_data: warningData
      });

      if (error) throw error;
      
      alert(`Đã gửi cảnh báo tới ${selectedUser.display_name || selectedUser.username} thành công!`);
      closeModal();
    } catch (error) {
      console.error(error);
      alert("Lỗi khi gửi cảnh báo: " + error.message + "\n(Hãy chắc chắn bạn đã chạy lệnh tạo function admin_send_warning trong SQL Editor)");
    } finally {
      setSubmitting(false);
    }
  };

  // --- HÀM XỬ LÝ SUBMIT BAN (CHẶN) ---
  const handleSubmitBan = async () => {
    setSubmitting(true);
    
    // Tính toán ngày mở khóa
    let bannedUntil = new Date();
    let label = "";

    switch (banDuration) {
      case '7days':
        bannedUntil.setDate(bannedUntil.getDate() + 7);
        label = "7 ngày";
        break;
      case '30days':
        bannedUntil.setDate(bannedUntil.getDate() + 30);
        label = "1 tháng";
        break;
      case '1year':
        bannedUntil.setFullYear(bannedUntil.getFullYear() + 1);
        label = "1 năm";
        break;
      case 'permanent':
        bannedUntil.setFullYear(9999);
        label = "Vĩnh viễn";
        break;
      default:
        break;
    }

    const banDateString = bannedUntil.toISOString();

    try {
      // SỬ DỤNG RPC (Database Function) thay vì update trực tiếp
      const { error } = await supabase.rpc('admin_update_ban_status', {
        target_user_id: selectedUser.user_id,
        ban_until: banDateString
      });

      if (error) throw error;

      alert(`Đã chặn người dùng ${selectedUser.username} (${label})`);
      
      // Cập nhật UI ngay lập tức
      setUsers(users.map(u => 
        u.user_id === selectedUser.user_id 
          ? { ...u, banned_until: banDateString } 
          : u
      ));
      
      closeModal();
    } catch (error) {
      console.error(error);
      alert("Lỗi khi chặn user: " + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  // --- HÀM XỬ LÝ UNBAN (HỦY CHẶN) ---
  const handleUnban = async (user) => {
    if (!confirm(`Bạn có chắc muốn hủy chặn (mở khóa) cho tài khoản @${user.username}?`)) return;

    try {
      // SỬ DỤNG RPC để mở khóa (gửi null vào ban_until)
      const { error } = await supabase.rpc('admin_update_ban_status', {
        target_user_id: user.user_id,
        ban_until: null
      });

      if (error) throw error;

      alert(`Đã mở khóa tài khoản @${user.username} thành công!`);

      // Cập nhật lại state local
      setUsers(users.map(u => 
        u.user_id === user.user_id 
          ? { ...u, banned_until: null } 
          : u
      ));

    } catch (error) {
      console.error(error);
      alert("Lỗi khi mở khóa: " + error.message);
    }
  };

  // Helper check xem user có đang bị ban không
  const isBanned = (user) => {
    if (!user.banned_until) return false;
    return new Date(user.banned_until) > new Date();
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6 text-slate-800">Quản lý người dùng</h2>
      
      <DataTable headers={['Avatar', 'Thông tin', 'Trạng thái', 'Ngày tạo', 'Hành động']}>
        {users.map(user => (
          <tr key={user.user_id} className={`transition-colors ${isBanned(user) ? 'bg-red-50 hover:bg-red-100' : 'hover:bg-slate-50'}`}>
            <td className="p-4">
              <img 
                src={user.avatar_url || 'https://via.placeholder.com/40'} 
                className="w-10 h-10 rounded-full bg-gray-200 object-cover border border-slate-200"
                alt="avatar"
              />
            </td>
            <td className="p-4">
              <div className="font-medium text-slate-900">{user.display_name || 'No Name'}</div>
              <div className="text-sm text-slate-500">@{user.username}</div>
            </td>
            <td className="p-4">
               {isBanned(user) ? (
                 <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                   Đang bị chặn
                 </span>
               ) : (
                 <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                   Hoạt động
                 </span>
               )}
            </td>
            <td className="p-4 text-sm text-slate-500">
              {new Date(user.created_at).toLocaleDateString('vi-VN')}
            </td>
            <td className="p-4">
              <div className="flex space-x-2">
                <button 
                  onClick={() => openWarnModal(user)}
                  className="flex items-center px-3 py-1.5 bg-amber-50 text-amber-600 hover:bg-amber-100 border border-amber-200 rounded-md text-sm font-medium transition-colors"
                >
                  <AlertCircle size={16} className="mr-1.5" />
                  Cảnh báo
                </button>
                
                {/* Logic hiển thị nút Chặn hoặc Hủy chặn */}
                {isBanned(user) ? (
                   <button 
                    onClick={() => handleUnban(user)}
                    className="flex items-center px-3 py-1.5 bg-green-50 text-green-600 hover:bg-green-100 border border-green-200 rounded-md text-sm font-medium transition-colors"
                  >
                    <Unlock size={16} className="mr-1.5" />
                    Hủy chặn
                  </button>
                ) : (
                  <button 
                    onClick={() => openBanModal(user)}
                    className="flex items-center px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 rounded-md text-sm font-medium transition-colors"
                  >
                    <Ban size={16} className="mr-1.5" />
                    Chặn
                  </button>
                )}
              </div>
            </td>
          </tr>
        ))}
      </DataTable>

      {/* --- MODAL CẢNH BÁO --- */}
      {modalType === 'warn' && selectedUser && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-amber-50 p-4 border-b border-amber-100 flex justify-between items-center">
              <h3 className="font-bold text-amber-800 flex items-center">
                <AlertCircle className="mr-2" size={20} />
                Gửi cảnh báo vi phạm
              </h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6">
              <p className="text-sm text-slate-600 mb-4">
                Gửi thông báo cảnh báo tới người dùng <span className="font-bold text-slate-900">@{selectedUser.username}</span>.
              </p>
              <label className="block text-sm font-medium text-slate-700 mb-2">Nội dung cảnh báo:</label>
              <textarea 
                className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none min-h-[100px]"
                placeholder="Ví dụ: Bạn đã vi phạm quy tắc cộng đồng về ngôn từ..."
                value={warnReason}
                onChange={(e) => setWarnReason(e.target.value)}
              ></textarea>
            </div>

            <div className="p-4 bg-slate-50 flex justify-end space-x-3">
              <button onClick={closeModal} className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg text-sm font-medium">
                Hủy bỏ
              </button>
              <button 
                onClick={handleSubmitWarn} 
                disabled={submitting}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-medium flex items-center disabled:opacity-50"
              >
                {submitting ? <Loader2 size={16} className="mr-2 animate-spin"/> : <Check size={16} className="mr-2" />}
                Gửi cảnh báo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL BAN/CHẶN --- */}
      {modalType === 'ban' && selectedUser && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-red-50 p-4 border-b border-red-100 flex justify-between items-center">
              <h3 className="font-bold text-red-800 flex items-center">
                <Ban className="mr-2" size={20} />
                Khóa tài khoản
              </h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6">
               <p className="text-sm text-slate-600 mb-4">
                Bạn đang thực hiện khóa tài khoản của <span className="font-bold text-slate-900">@{selectedUser.username}</span>.
                Người dùng này sẽ không thể đăng nhập cho đến khi hết hạn khóa.
              </p>

              <label className="block text-sm font-medium text-slate-700 mb-2">Thời gian khóa:</label>
              <div className="relative">
                <select 
                  className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none appearance-none bg-white"
                  value={banDuration}
                  onChange={(e) => setBanDuration(e.target.value)}
                >
                  <option value="7days">7 Ngày</option>
                  <option value="30days">1 Tháng</option>
                  <option value="1year">1 Năm</option>
                  <option value="permanent">Vĩnh viễn</option>
                </select>
                <Clock className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              </div>

              <div className="mt-4 p-3 bg-red-50 rounded-lg border border-red-100">
                <p className="text-xs text-red-600">
                  ⚠️ Hành động này sẽ cập nhật trạng thái "Banned" trong hồ sơ người dùng.
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 flex justify-end space-x-3">
              <button onClick={closeModal} className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg text-sm font-medium">
                Hủy bỏ
              </button>
              <button 
                onClick={handleSubmitBan} 
                disabled={submitting}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium flex items-center disabled:opacity-50"
              >
                {submitting ? <Loader2 size={16} className="mr-2 animate-spin"/> : <Ban size={16} className="mr-2" />}
                Xác nhận khóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}