import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { AppConfig } from "../../config/ilb.config";

const getPageTitle = (pathname: string) => {
    if (pathname === "/" || pathname === "/control-center") return "Control Center";
    if (/^\/[^/]+\/control-center$/.test(pathname)) return "Device Monitor";
    if (pathname === "/login") return "Sign In";
    if (pathname === "/register") return "Register";
    if (pathname === "/forgot-password") return "Forgot Password";
    if (pathname === "/reset-password") return "Reset Password";
    if (pathname === "/management/user") return "User Management";
    if (pathname === "/management/role") return "Role Management";
    if (pathname === "/management/vehicle") return "Vehicle Management";
    if (pathname === "/management/device") return "Device Management";
    if (pathname === "/management/device-installation") return "Device Installation";
    if (pathname === "/management") return "Management";
    return "Page Not Found";
};

const PageTitle: React.FC = () => {
    const { pathname } = useLocation();

    useEffect(() => {
        document.title = `${getPageTitle(pathname)} - ${AppConfig.orgKm}`;
    }, [pathname]);

    return null;
};

export default PageTitle;
