import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import DataTable from '../components/DataTable';
import { Ban, AlertCircle, X, Check, Clock } from 'lucide-react';

export default function Users() {
  const [users, setUsers] = useState([]);
  
  // State quản lý Modal
  const [selectedUser, setSelectedUser] = useState(null);
  const [modalType, setModalType] = useState(null); // 'warn' hoặc 'ban' hoặc null
  
  // State dữ liệu form
  const [warnReason, setWarnReason] = useState('');
  const [banDuration, setBanDuration] = useState('7days');

  useEffect(() => {
    getUsers();
  }, []);

  async function getUsers() {
    const { data } = await supabase.from('user_profiles').select('*').limit(50);
    if (data) setUsers(data);
  }

  // --- HÀM XỬ LÝ MỞ MODAL ---
  const openWarnModal = (user) => {
    setSelectedUser(user);
    setModalType('warn');
    setWarnReason(''); // Reset nội dung cũ
  };

  const openBanModal = (user) => {
    setSelectedUser(user);
    setModalType('ban');
    setBanDuration('7days'); // Reset về mặc định
  };

  const closeModal = () => {
    setSelectedUser(null);
    setModalType(null);
  };

  // --- HÀM XỬ LÝ SUBMIT ---
  const handleSubmitWarn = async () => {
    if (!warnReason.trim()) return alert("Vui lòng nhập nội dung cảnh báo!");

    // TODO: Gọi API lưu cảnh báo vào database (ví dụ bảng `user_notifications`)
    console.log(`Gửi cảnh báo tới user ${selectedUser.user_id}: ${warnReason}`);
    
    alert(`Đã gửi cảnh báo tới ${selectedUser.display_name} thành công!`);
    closeModal();
  };

  const handleSubmitBan = async () => {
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
        bannedUntil = null; // Null đại diện cho vĩnh viễn
        label = "Vĩnh viễn";
        break;
      default:
        break;
    }

    const banDateString = bannedUntil ? bannedUntil.toISOString() : '9999-12-31';

    // TODO: Gọi API update trạng thái user trong Database
    // Ví dụ: await supabase.from('users').update({ banned_until: banDateString }).eq('id', selectedUser.user_id)
    
    console.log(`Ban user ${selectedUser.user_id}. Thời hạn: ${label}. Đến ngày: ${banDateString}`);
    
    alert(`Đã chặn người dùng ${selectedUser.display_name} (${label})`);
    
    // Ẩn user khỏi danh sách để demo
    setUsers(users.filter(u => u.user_id !== selectedUser.user_id));
    closeModal();
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6 text-slate-800">Quản lý người dùng</h2>
      
      <DataTable headers={['Avatar', 'Thông tin', 'Bio', 'Ngày tạo', 'Hành động']}>
        {users.map(user => (
          <tr key={user.user_id} className="hover:bg-slate-50 transition-colors">
            <td className="p-4">
              <img 
                src={user.avatar_url || 'https://via.placeholder.com/40'} 
                className="w-10 h-10 rounded-full bg-gray-200 object-cover border border-slate-200"
              />
            </td>
            <td className="p-4">
              <div className="font-medium text-slate-900">{user.display_name}</div>
              <div className="text-sm text-slate-500">@{user.username}</div>
            </td>
            <td className="p-4 text-slate-500 truncate max-w-xs">{user.bio || '-'}</td>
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
                
                <button 
                  onClick={() => openBanModal(user)}
                  className="flex items-center px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 rounded-md text-sm font-medium transition-colors"
                >
                  <Ban size={16} className="mr-1.5" />
                  Chặn
                </button>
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
              <button onClick={handleSubmitWarn} className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-medium flex items-center">
                <Check size={16} className="mr-2" /> Gửi cảnh báo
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
                Người dùng này sẽ không thể đăng nhập trong thời gian bị khóa.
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
                  <option value="permanent">Vĩnh viễn (Không thời hạn)</option>
                </select>
                <Clock className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              </div>

              <div className="mt-4 p-3 bg-red-50 rounded-lg border border-red-100">
                <p className="text-xs text-red-600">
                  ⚠️ Hành động này sẽ ngay lập tức đăng xuất người dùng khỏi hệ thống.
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 flex justify-end space-x-3">
              <button onClick={closeModal} className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg text-sm font-medium">
                Hủy bỏ
              </button>
              <button onClick={handleSubmitBan} className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium flex items-center">
                <Ban size={16} className="mr-2" /> Xác nhận khóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}