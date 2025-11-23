import { Outlet, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Flag, Image, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom'; 

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();

  const menuItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/users', label: 'Users', icon: Users },
    { path: '/reports', label: 'Reports', icon: Flag },
    { path: '/content', label: 'Content', icon: Image },
  ];
  const handleLogout = () => {
    // Xóa token đăng nhập
    localStorage.removeItem('admin_token');
    // Chuyển hướng về trang login
    navigate('/login');
  };

  return (
    <div className="flex bg-slate-50 min-h-screen">
      {/* Sidebar cố định */}
      <div className="w-64 bg-slate-900 text-white flex flex-col h-screen fixed left-0 top-0 z-10">
        <div className="p-6 border-b border-slate-800">
          <h1 className="text-2xl font-bold text-blue-500">Admin Panel</h1>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center px-4 py-3 rounded-lg transition-colors ${
                  isActive ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                <Icon size={20} className="mr-3" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button onClick={handleLogout} className="flex items-center w-full px-4 py-3 text-red-400 hover:bg-slate-800 rounded-lg">
            <LogOut size={20} className="mr-3" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 flex-1 p-8">
        <Outlet />
      </div>
    </div>
  );
}