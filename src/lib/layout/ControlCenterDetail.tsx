import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { CarFront, ChevronDown, Gauge, X } from "lucide-react";
import { CheckmarkCircle24Filled } from "@fluentui/react-icons";
import Header from "./components/Header";
import { cameraFeeds } from "../constants/CameraFeeds";
import StreamVideoLive from "../../app/modules/control-center/components/StreamVideoLive";
import StreamSubVideo from "../../app/modules/control-center/components/StreamSubVideo";
import StreamFeedSummary from "../../app/modules/control-center/components/StreamFeedSummary";
import StreamGpsOverlay from "../../app/modules/control-center/components/GpsOverlay";
import { useGpsStatus } from "../../app/modules/control-center/core/useGpsStatus";
import { useHeaderStore } from "../store/useHeaderStore";
import { AlertToast } from "../helpers/shared/toaster/Toaster";
import { useVehiclesQuery } from "../../app/modules/account/vehicle/core/query";
import { useInstallationsQuery } from "../../app/modules/account/device-installation/core/query";
import { useDevicesQuery } from "../../app/modules/account/device-management/core/query";

const ControlCenterDetail: React.FC = () => {
    const speedLimitKph = 100;
    const demoDetectedPlate = "2A-1234";
    const location = useLocation();
    const navigate = useNavigate();
    const { deviceKey } = useParams<{ deviceKey: string }>();

    const { data: installations = [] } = useInstallationsQuery(); // opens one listener
    const { data: vehicles = [] } = useVehiclesQuery();
    const { data: devices = [] } = useDevicesQuery();
    const [mainCameraId, setMainCameraId] = useState(cameraFeeds[0].id);
    const [liveSubCameras, setLiveSubCameras] = useState<Record<string, boolean>>({});
    const [isMainCameraLive, setIsMainCameraLive] = useState(false);
    const [showDetectionEvent, setShowDetectionEvent] = useState(false);
    const [speedEventKph, setSpeedEventKph] = useState<number | null>(null);
    const [showLoginToast, setShowLoginToast] = useState(false);
    const { data: gps } = useGpsStatus("TVJ860-GIR");
    const mainCamera = cameraFeeds.find((camera) => camera.id === mainCameraId) ?? cameraFeeds[0];
    const subCameras = cameraFeeds.filter((camera) => camera.id !== mainCamera.id);

    const isHeaderVisible = useHeaderStore((state) => state.isVisible);
    const openHeader = useHeaderStore((state) => state.open);
    const closeHeader = useHeaderStore((state) => state.close);

    const monitorRef = useRef<HTMLElement>(null);
    const wasOverSpeedLimit = useRef(false);
    const speedEventTimeout = useRef<number | null>(null);
    const activeStreamCount = (isMainCameraLive ? 1 : 0)
        + subCameras.filter((camera) => liveSubCameras[camera.id]).length;
    const offlineStreamCount = cameraFeeds.length - activeStreamCount;

    const selectedInstallation = deviceKey
        ? installations.find((installation) => installation.deviceKey === deviceKey)
        : installations[0];
    const selectedDevice = devices.find(
        (device) => device.key === deviceKey,
    );
    const selectedDeviceName = selectedDevice?.name
        || selectedInstallation?.label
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
    }, [mainCamera.id]);

    useEffect(() => {
        setShowDetectionEvent(false);
        let dismissTimeout: number | undefined;
        const showDemoDetection = () => {
            setShowDetectionEvent(true);
            window.clearTimeout(dismissTimeout);
            dismissTimeout = window.setTimeout(() => setShowDetectionEvent(false), 5000);
        };
        const firstEventTimeout = window.setTimeout(showDemoDetection, 3500);
        const eventInterval = window.setInterval(showDemoDetection, 15000);

        return () => {
            window.clearTimeout(firstEventTimeout);
            window.clearInterval(eventInterval);
            window.clearTimeout(dismissTimeout);
        };
    }, [mainCamera.id]);

    useEffect(() => {
        const isOverSpeedLimit =
            gps?.state !== "failed" && gps !== undefined && gps.speedKph > speedLimitKph;

        if (!isOverSpeedLimit) {
            wasOverSpeedLimit.current = false;
            return;
        }
        if (wasOverSpeedLimit.current || !gps) return;

        wasOverSpeedLimit.current = true;
        setSpeedEventKph(gps.speedKph);
        window.clearTimeout(speedEventTimeout.current ?? undefined);
        speedEventTimeout.current = window.setTimeout(() => setSpeedEventKph(null), 6000);
    }, [gps, speedLimitKph]);

    useEffect(
        () => () => window.clearTimeout(speedEventTimeout.current ?? undefined),
        [],
    );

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
                {showDetectionEvent && isMainCameraLive && (
                    <>
                        <div className="camera-detection-box" aria-hidden="true">
                            <span>DEMO · {demoDetectedPlate}</span>
                        </div>
                    </>
                )}
                {speedEventKph !== null && isMainCameraLive && (
                    <div className="camera-speed-marker" role="status">
                        <Gauge size={14} aria-hidden="true" />
                        DEMO · {speedEventKph} km/h
                    </div>
                )}
                {isMainCameraLive && (showDetectionEvent || speedEventKph !== null) && (
                    <div className="camera-event-stack" aria-live="polite">
                        {showDetectionEvent && (
                            <div className="camera-event-toast camera-detection-toast" role="status">
                                <CarFront size={20} aria-hidden="true" />
                                <div>
                                    <strong>Demo detection event</strong>
                                    <span>
                                        Plate {demoDetectedPlate} detected · {mainCamera.id}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Dismiss vehicle detection event"
                                    onClick={() => setShowDetectionEvent(false)}
                                >
                                    <X size={16} aria-hidden="true" />
                                </button>
                            </div>
                        )}
                        {speedEventKph !== null && (
                            <div className="camera-event-toast camera-speed-toast" role="status">
                                <Gauge size={20} aria-hidden="true" />
                                <div>
                                    <strong>Demo speed alert</strong>
                                    <span>
                                        {speedEventKph} km/h · Limit {speedLimitKph} km/h · {mainCamera.id}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Dismiss speed alert"
                                    onClick={() => setSpeedEventKph(null)}
                                >
                                    <X size={16} aria-hidden="true" />
                                </button>
                            </div>
                        )}
                    </div>
                )}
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

                <StreamGpsOverlay gps={gps} speedLimitKph={speedLimitKph} />

                {/* <StreamControls controls={controls} isLive={isMainCameraLive} /> */}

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

export default ControlCenterDetail;