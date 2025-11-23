import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import DataTable from '../components/DataTable';

export default function Content() {
  const [moments, setMoments] = useState([]);

  useEffect(() => {
    async function getMoments() {
      const { data } = await supabase.from('moments').select('*').order('created_at', { ascending: false }).limit(20);
      if (data) setMoments(data);
    }
    getMoments();
  }, []);

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Quản lý nội dung (Moments)</h2>
      <DataTable headers={['Preview', 'Media Type', 'Caption', 'Ngày đăng', 'Xóa']}>
        {moments.map(m => (
          <tr key={m.id} className="hover:bg-slate-50">
            <td className="p-4">
              {m.media_type === 'image' 
                ? <img src={m.media_url} className="w-16 h-16 object-cover rounded bg-gray-200" />
                : <div className="w-16 h-16 bg-gray-800 text-white flex items-center justify-center rounded text-xs">Video</div>
              }
            </td>
            <td className="p-4 capitalize">{m.media_type}</td>
            <td className="p-4 max-w-xs truncate">{m.caption}</td>
            <td className="p-4 text-sm">{new Date(m.created_at).toLocaleDateString('vi-VN')}</td>
            <td className="p-4">
              <button className="text-red-500 font-bold text-sm hover:underline">Xóa</button>
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}