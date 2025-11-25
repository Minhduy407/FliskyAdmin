import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import DataTable from '../components/DataTable';
import { Trash2, Eye, FileText, Image as ImageIcon, Loader2, AlertTriangle } from 'lucide-react';

export default function Content() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    getPosts();
  }, []);

  async function getPosts() {
    setLoading(true);
    try {
      // BƯỚC 1: Lấy danh sách bài viết (không join bảng để tránh lỗi relation)
      const { data: postsData, error: postsError } = await supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (postsError) throw postsError;

      if (!postsData || postsData.length === 0) {
        setPosts([]);
        setLoading(false);
        return;
      }

      // BƯỚC 2: Lấy danh sách user_id từ các bài viết
      const userIds = [...new Set(postsData.map(post => post.user_id))];

      // BƯỚC 3: Lấy thông tin profile của các user đó
      const { data: profilesData, error: profilesError } = await supabase
        .from('user_profiles')
        .select('user_id, username, display_name, avatar_url')
        .in('user_id', userIds);

      if (profilesError) throw profilesError;

      // BƯỚC 4: Ghép thông tin profile vào bài viết (Mapping)
      // Tạo Map để tra cứu cho nhanh
      const profilesMap = (profilesData || []).reduce((acc, profile) => {
        acc[profile.user_id] = profile;
        return acc;
      }, {});

      const mergedPosts = postsData.map(post => ({
        ...post,
        author: profilesMap[post.user_id] || null // Gán thông tin tác giả vào
      }));

      setPosts(mergedPosts);

    } catch (error) {
      console.error("Lỗi lấy dữ liệu bài viết:", error);
      // alert("Có lỗi khi tải danh sách bài viết");
    } finally {
      setLoading(false);
    }
  }

  const handleDeletePost = async (postId) => {
    if (!confirm('Bạn có chắc chắn muốn xóa bài viết này? Hành động này nhằm xử lý vi phạm tiêu chuẩn cộng đồng.')) return;

    setDeletingId(postId);
    try {
      // Gọi lệnh xóa
      const { error } = await supabase.from('posts').delete().eq('id', postId);

      if (error) throw error;

      // Cập nhật UI
      setPosts(posts.filter(p => p.id !== postId));
      // alert("Đã xóa bài viết thành công!");
    } catch (error) {
      console.error(error);
      alert("Lỗi khi xóa bài viết: " + error.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Quản lý bài đăng (Posts)</h2>
        <button 
          onClick={getPosts}
          className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
        >
          Làm mới danh sách
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="animate-spin text-slate-400" size={32} />
        </div>
      ) : (
        <DataTable headers={['Người đăng', 'Hình ảnh', 'Nội dung (Caption)', 'Ngày đăng', 'Hành động']}>
          {posts.map(post => (
            <tr key={post.id} className="hover:bg-slate-50 transition-colors">
              {/* Cột Người đăng */}
              <td className="p-4">
                <div className="flex items-center gap-3">
                  <img 
                    src={post.author?.avatar_url || 'https://via.placeholder.com/40'} 
                    className="w-10 h-10 rounded-full bg-gray-200 object-cover border border-slate-200"
                    alt="Author"
                  />
                  <div>
                    <div className="font-medium text-slate-900 text-sm">
                      {post.author?.display_name || 'Unknown User'}
                    </div>
                    <div className="text-xs text-slate-500">@{post.author?.username || 'no_username'}</div>
                  </div>
                </div>
              </td>

              {/* Cột Hình ảnh */}
              <td className="p-4">
                {post.image_url ? (
                  <div className="relative group w-24 h-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                    <img 
                      src={post.image_url} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      alt="Post content"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = 'https://via.placeholder.com/150?text=Error';
                      }}
                    />
                  </div>
                ) : (
                  <div className="w-24 h-24 rounded-lg border border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-slate-400">
                    <FileText size={24} />
                    <span className="text-[10px] mt-1">No Image</span>
                  </div>
                )}
              </td>

              {/* Cột Nội dung */}
              <td className="p-4">
                <div className="max-w-xs">
                  <p className="text-sm text-slate-700 line-clamp-3">
                    {post.caption || <span className="italic text-slate-400">Không có nội dung mô tả</span>}
                  </p>
                </div>
              </td>

              {/* Cột Ngày đăng */}
              <td className="p-4 text-sm text-slate-500 whitespace-nowrap">
                {new Date(post.created_at).toLocaleDateString('vi-VN')}
                <br/>
                <span className="text-xs opacity-70">
                  {new Date(post.created_at).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})}
                </span>
              </td>

              {/* Cột Hành động */}
              <td className="p-4">
                <button 
                  onClick={() => handleDeletePost(post.id)}
                  disabled={deletingId === post.id}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 rounded-md text-sm font-medium transition-colors disabled:opacity-50"
                  title="Xóa bài vi phạm"
                >
                  {deletingId === post.id ? <Loader2 size={16} className="animate-spin"/> : <Trash2 size={16} />}
                  <span>Xóa</span>
                </button>
              </td>
            </tr>
          ))}
          
          {posts.length === 0 && !loading && (
            <tr>
              <td colSpan={5} className="p-8 text-center text-slate-500">
                Chưa có bài đăng nào trong hệ thống.
              </td>
            </tr>
          )}
        </DataTable>
      )}
    </div>
  );
}