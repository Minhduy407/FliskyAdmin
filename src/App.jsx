import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import Reports from './pages/Reports';
import Content from './pages/Content';
import Login from './pages/Login'; // <--- Import trang Login

// Component bảo vệ: Nếu chưa có token thì đá về Login
const ProtectedRoute = ({ children }) => {
  const isAuth = localStorage.getItem('admin_token') === 'logged_in_true';
  return isAuth ? children : <Navigate to="/login" replace />;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Route công khai: Login */}
        <Route path="/login" element={<Login />} />

        {/* Route cần bảo vệ: Bọc tất cả trong ProtectedRoute */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="users" element={<Users />} />
          <Route path="reports" element={<Reports />} />
          <Route path="content" element={<Content />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;