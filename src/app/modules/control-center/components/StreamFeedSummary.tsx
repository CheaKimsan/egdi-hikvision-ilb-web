import { LocateFixed } from "lucide-react";

type StreamFeedSummaryProps = {
    cameraCount: number;
    deviceName: string;
    location: string;
    activeCount: number;
    offlineCount: number;
};

const StreamFeedSummary: React.FC<StreamFeedSummaryProps> = ({
    cameraCount,
    deviceName,
    location,
    activeCount,
    offlineCount,
}) => (
    <div
        className="control-center-feed-summary"
        role="status"
        aria-label={`${deviceName}, ${location}, ${cameraCount} cameras, ${activeCount} streams active, ${offlineCount} offline`}
    >
        <div className="control-center-feed-summary-model flex items-center gap-2">
            <span className={`control-center-status-dot ${activeCount > 0 ? "control-center-status-dot--live" : "control-center-status-dot--offline"}`} />
            <strong title={deviceName}>{deviceName}</strong>
        </div>

        <span className="control-center-feed-summary-divider" />

        <div className="control-center-feed-summary-metric flex gap-2 items-center justify-center">
            <LocateFixed size={16} aria-hidden="true" />
            <strong>{location}</strong>
        </div>

        <span className="control-center-feed-summary-divider" />

        <div className="control-center-feed-summary-metric control-center-feed-summary-metric--online flex items-center">
            <strong className="mx-1">{activeCount}</strong>
            <strong>Online</strong>
        </div>

        <span className="control-center-feed-summary-divider" />

        <div className="control-center-feed-summary-metric control-center-feed-summary-metric--offline flex items-center">
            <strong className="mx-1">{offlineCount}</strong>
            <strong>Offline</strong>
        </div>
    </div>
);

export default StreamFeedSummary;