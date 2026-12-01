import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { CheckmarkCircle24Filled } from "@fluentui/react-icons";
import Header from "./components/Header";
import { cameraFeeds } from "../constants/CameraFeeds";
import StreamVideoLive from "../../app/modules/control-center/components/StreamVideoLive";
import StreamSubVideo from "../../app/modules/control-center/components/StreamSubVideo";
import StreamFeedSummary from "../../app/modules/control-center/components/StreamFeedSummary";
import StreamGpsOverlay from "../../app/modules/control-center/components/GpsOverlay";
import { useGpsStatus } from "../../app/modules/control-center/core/useGpsStatus";
import { useVideoControls } from "../../app/modules/control-center/core/useVideoControl";
import StreamControls from "../../app/modules/control-center/components/StreamControl";
import { useHeaderStore } from "../store/useHeaderStore";
import { AlertToast } from "../helpers/shared/toaster/Toaster";
import { useVehiclesQuery } from "../../app/modules/account/vehicle/core/query";
import { useInstallationsQuery } from "../../app/modules/account/device-installation/core/query";
import { useDevicesQuery } from "../../app/modules/account/device-management/core/query";
import InstallationSelector from "../../app/modules/control-center/components/DeviceSelector";

const ControlCenter: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const { data: installations = [] } = useInstallationsQuery(); // opens one listener
    const { data: vehicles = [] } = useVehiclesQuery();
    const { data: devices = [] } = useDevicesQuery();
    const [mainCameraId, setMainCameraId] = useState(cameraFeeds[0].id);
    const [liveSubCameras, setLiveSubCameras] = useState<Record<string, boolean>>({});
    const [isMainCameraLive, setIsMainCameraLive] = useState(false);
    const [showLoginToast, setShowLoginToast] = useState(false);
    const [selectedInstallationKey, setSelectedInstallationKey] = useState<string | null>(null);
    const { data: gps } = useGpsStatus("TVJ860-GIR"); // TODO: use the selected installation's GPS device id
    const mainCamera = cameraFeeds.find((camera) => camera.id === mainCameraId) ?? cameraFeeds[0];
    const subCameras = cameraFeeds.filter((camera) => camera.id !== mainCamera.id);

    const isHeaderVisible = useHeaderStore((state) => state.isVisible);
    const openHeader = useHeaderStore((state) => state.open);
    const closeHeader = useHeaderStore((state) => state.close);

    const monitorRef = useRef<HTMLElement>(null);
    const controls = useVideoControls(monitorRef, mainCamera.id);

    const activeStreamCount = (isMainCameraLive ? 1 : 0)
        + subCameras.filter((camera) => liveSubCameras[camera.id]).length;
    const offlineStreamCount = cameraFeeds.length - activeStreamCount;

    const selectedInstallation = installations.find(
        (installation) => installation.key === selectedInstallationKey,
    );
    const selectedDevice = devices.find(
        (device) => device.key === selectedInstallation?.deviceKey,
    );
    const selectedDeviceName = selectedDevice?.name
        || selectedInstallation?.label
        || selectedDevice?.deviceCode
        || "Select device";

    // location follows the selected installation (falls back to all installations)
    const locationSource = selectedInstallation ? [selectedInstallation] : installations;
    const installedVehicleKeys = new Set(
        locationSource.map((installation) => installation.vehicleKey),
    );
    const vehicleLocation = Array.from(
        new Set(
            Array.from(installedVehicleKeys, (vehicleKey) =>
                vehicles.find(
                    (vehicle) =>
                        vehicle.key === vehicleKey || vehicle.vehicleCode === vehicleKey,
                )?.province,
            ).filter((province): province is string => Boolean(province)),
        ),
    ).join(", ") || "N/A";

    useEffect(() => {
        setIsMainCameraLive(false);
    }, [mainCameraId]);

    useEffect(() => {
        if (!selectedInstallationKey && installations.length > 0) {
            setSelectedInstallationKey(installations[0].key);
        }
    }, [installations, selectedInstallationKey]);

    useEffect(() => {
        const state = location.state as { LoggedIn?: boolean } | null;
        if (state?.LoggedIn) {
            setShowLoginToast(true);
            navigate(location.pathname, { replace: true, state: null });
        }
    }, [location.state, location.pathname, navigate]);

    return (
        <div className="control-center-shell">
            <AlertToast
                message="ចូលប្រព័ន្ធបានជោគជ័យ!"
                intent="success"
                icon={<CheckmarkCircle24Filled style={{ color: "#107c10" }} />}
                open={showLoginToast}
            />

            {isHeaderVisible ? (
                <Header onClose={closeHeader} />
            ) : (
                <button
                    type="button"
                    className="control-center-header-toggle"
                    aria-label="Show header"
                    onClick={openHeader}
                >
                    <ChevronDown size={20} aria-hidden="true" />
                </button>
            )}

            <main
                ref={monitorRef}
                className="control-center-monitor"
                aria-label="Camera monitoring"
            >
                <StreamVideoLive
                    key={mainCamera.id}
                    camera={mainCamera}
                    variant="main"
                    onStreamStatusChange={setIsMainCameraLive}
                />
                <div className="stream-brackets" aria-hidden="true">
                    <span className="stream-bracket stream-bracket--top-left" />
                    <span className="stream-bracket stream-bracket--top-right" />
                    <span className="stream-bracket stream-bracket--bottom-left" />
                    <span className="stream-bracket stream-bracket--bottom-right" />
                    <span className="stream-crosshair" />
                </div>
                <div className="control-center-main-label">
                    <span
                        className={`control-center-status-dot ${isMainCameraLive ? "control-center-status-dot--live" : "control-center-status-dot--offline"}`}
                        role="img"
                        aria-label={isMainCameraLive ? "Stream active" : "No active stream"}
                    />
                    <span>{mainCamera.id}</span>
                    <strong>{mainCamera.label}</strong>
                    <span>{mainCamera.location}</span>
                </div>

                <StreamFeedSummary
                    cameraCount={cameraFeeds.length}
                    deviceName={selectedDeviceName}
                    location={vehicleLocation}
                    activeCount={activeStreamCount}
                    offlineCount={offlineStreamCount}
                />

                <StreamGpsOverlay gps={gps} speedLimitKph={100} />

                <InstallationSelector
                    installations={installations}
                    devices={devices}
                    selectedKey={selectedInstallationKey}
                    onSelect={setSelectedInstallationKey}
                />

                <StreamControls controls={controls} isLive={isMainCameraLive} />

                <StreamSubVideo
                    cameras={subCameras}
                    liveByCameraId={liveSubCameras}
                    timestamp={
                        selectedInstallation?.updatedAt?.toDate()
                        ?? selectedInstallation?.installedAt?.toDate()
                        ?? null
                    }
                    onSelect={setMainCameraId}
                    onStreamStatusChange={(cameraId, isLive) =>
                        setLiveSubCameras((current) => ({ ...current, [cameraId]: isLive }))
                    }
                />
            </main>
        </div>
    );
};

export default ControlCenter;