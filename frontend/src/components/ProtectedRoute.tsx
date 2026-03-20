import { Navigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import { Spin, Result } from "antd";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: string;
}

export default function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, loading, token } = useAuthStore();

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return (
      <Result
        status="403"
        title="403"
        subTitle="You do not have permission to access this page."
      />
    );
  }

  return <>{children}</>;
}
