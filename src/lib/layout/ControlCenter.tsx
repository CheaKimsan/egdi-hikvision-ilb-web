import { ArrowRight, Camera, Cpu, MapPin, Radio, VideoOff } from "lucide-react";
import { useState } from "react";
import { cameraFeeds } from "../constants/CameraFeeds";
import Header from "./components/Header";
import { useDevicesQuery } from "../../app/modules/account/device-management/core/query";
import { useInstallationsQuery } from "../../app/modules/account/device-installation/core/query";
import { useVehiclesQuery } from "../../app/modules/account/vehicle/core/query";
import { useNavigate } from "react-router-dom";

type VideoState = "connecting" | "streaming" | "paused" | "offline";

const ControlCenter: React.FC = () => {
    const [videoStates, setVideoStates] = useState<Record<string, VideoState>>({});
    const { data: devices = [], isLoading, isError } = useDevicesQuery();
    const {
        data: installations = [],
        isLoading: isInstallationsLoading,
        isError: isInstallationsError,
    } = useInstallationsQuery();
    const {
        data: vehicles = [],
        isLoading: isVehiclesLoading,
        isError: isVehiclesError,
    } = useVehiclesQuery();
    const navigate = useNavigate();
    const demoVideos = cameraFeeds.filter((camera) => camera.src);
    const activatedDevices = devices.filter((device) => device.activated);

    const setVideoState = (deviceKey: string, state: VideoState) =>
        setVideoStates((current) => ({ ...current, [deviceKey]: state }));

    return (
        <div className="control-center-shell">
            <Header />
            <main className="control-center-demo">
                <section className="control-center-demo-grid" aria-label="Demo video feeds">
                    {isLoading && <p className="control-center-demo-message">Loading devices…</p>}
                    {isError && (
                        <p className="control-center-demo-message control-center-demo-message--error">
                            Could not load devices.
                        </p>

                    )}
                    {!isLoading && !isError && activatedDevices.length === 0 && (
                        <p className="control-center-demo-message">No activated devices found.</p>
                    )}
                    {activatedDevices.map((device, index) => {
                        const preview = demoVideos.length
                            ? demoVideos[index % demoVideos.length]
                            : undefined;
                        const installation = installations.find(
                            (item) => item.deviceKey === device.key,
                        );
                        const vehicle = installation
                            ? vehicles.find(
                                (item) =>
                                    item.key === installation.vehicleKey
                                    || item.vehicleCode === installation.vehicleKey,
                            )
                            : undefined;
                        const vehicleLocation =
                            isInstallationsLoading || isVehiclesLoading
                                ? "Loading vehicle location…"
                                : isInstallationsError || isVehiclesError
                                    ? "Vehicle location unavailable"
                                    : vehicle?.province || "Vehicle location not set";
                        const state: VideoState = videoStates[device.key]
                            ?? (preview?.src ? "connecting" : "offline");
                        const statusLabel = {
                            connecting: "Connecting",
                            streaming: "Live",
                            paused: "Paused",
                            offline: "No stream",
                        }[state];

                        return (
                            <article className="control-center-demo-card" key={device.key}>
                                <div className="control-center-demo-video">
                                    {preview?.src && state !== "offline" ? (
                                        <video
                                            src={preview.src}
                                            autoPlay
                                            muted
                                            loop
                                            playsInline
                                            preload="metadata"
                                            aria-label={`${device.name} demo preview`}
                                            onPlaying={() => setVideoState(device.key, "streaming")}
                                            onPause={() => setVideoState(device.key, "paused")}
                                            onWaiting={() => setVideoState(device.key, "connecting")}
                                            onError={() => setVideoState(device.key, "offline")}
                                        />
                                    ) : (
                                        <div className="control-center-demo-no-stream">
                                            <VideoOff size={28} aria-hidden="true" />
                                            <span>NO SIGNAL</span>
                                        </div>
                                    )}
                                    {state !== "offline" && (
                                        <>
                                            <span
                                                className={`control-center-demo-video-badge control-center-demo-video-badge--${state}`}
                                                role="status"
                                            >
                                                {state === "streaming"
                                                    ? <Radio size={13} aria-hidden="true" />
                                                    : <span aria-hidden="true" />}
                                                {statusLabel}
                                            </span>
                                            <span className="control-center-demo-camera-id">
                                                <MapPin size={13} aria-hidden="true" />
                                                {vehicleLocation}
                                            </span>
                                        </>
                                    )}
                                </div>
                                <div className="control-center-demo-card-details">
                                    <div className="control-center-demo-camera-title">
                                        <span className="control-center-demo-camera-icon">
                                            <Camera size={18} aria-hidden="true" />
                                        </span>
                                        <div>
                                            <h2>{device.name}</h2>
                                            <p>
                                                <Cpu size={13} aria-hidden="true" />
                                                {device.model} · {device.type.toUpperCase()}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="control-center-demo-loop-label">
                                        Demo preview
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    className="control-center-demo-open-button"
                                    onClick={() =>
                                        navigate(`/${encodeURIComponent(device.key)}/control-center`)
                                    }
                                >
                                    Open device
                                    <ArrowRight size={16} aria-hidden="true" />
                                </button>
                            </article>
                        );
                    })}
                </section>
            </main>
        </div>
    );
};

export default ControlCenter;