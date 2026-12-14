import {
    BrowserRouter,
    Navigate,
    Outlet,
    Route,
    Routes,
} from "react-router-dom";
import { useAuth } from "../modules/auth/AuthContext";
import AppLayout from "../../lib/layout/AppLayout";
import LoginPage from "../modules/auth/components/LoginPage";
import UserPage from "../modules/account/users/components/UserPage";
import RolePage from "../modules/account/roles/components/RolePage";
import DeviceManagementPage from "../modules/account/device-management/components/DeviceManagementPage";
import VehiclePage from "../modules/account/vehicle/components/VehiclePage";
import DeviceInstallationPage from "../modules/account/device-installation/components/DeviceInstallationPage";
import ControlCenterDetail from "../../lib/layout/ControlCenterDetail";
import ForgotPasswordPage from "../modules/auth/components/ForgotPasswordPage";
import RegisterPage from "../modules/auth/components/RegisterPage";
import ResetPasswordPage from "../modules/auth/components/ResetPassword";
import ControlCenter from "../../lib/layout/ControlCenter";
import PageTitle from "./PageTitle";

const ProtectedRoute = () => {
    const { user } = useAuth();

    return user ? <Outlet /> : <Navigate to="/login" replace />;
};

const AppRoute = () => (
    <BrowserRouter
        future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
        }}
    >
        <PageTitle />
        <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route element={<ProtectedRoute />}>
                <Route path="/" element={<ControlCenter />} />
                <Route path="/control-center" element={<Navigate to="/" replace />} />
                <Route path="/:deviceKey/control-center" element={<ControlCenterDetail />} />
                <Route path="/management" element={<AppLayout />}>
                    <Route index element={null} />
                    <Route path="user" element={<UserPage />} />
                    <Route path="role" element={<RolePage />} />
                    <Route path="vehicle" element={<VehiclePage />} />
                    <Route path="device" element={<DeviceManagementPage />} />
                    <Route path="device-installation" element={<DeviceInstallationPage />} />
                    <Route path="*" element={null} />
                </Route>
            </Route>
        </Routes>
    </BrowserRouter>
);

export default AppRoute;
