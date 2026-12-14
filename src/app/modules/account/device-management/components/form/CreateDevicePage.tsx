import { useEffect, useMemo, useState } from "react";
import { useFormik, type FormikErrors, type FormikTouched } from "formik";
import * as Yup from "yup";
import { Button, Dropdown, Field, Input, Option, Switch } from "@fluentui/react-components";
import { AddRegular, DeleteRegular, ServerRegular, VideoRegular } from "@fluentui/react-icons";
import OpenDrawer from "../../../../../../lib/helpers/shared/drawer/OpenDrawer";
import CustomBtn from "../../../../../../lib/helpers/shared/button/CustomBtn";
import ConfirmCreateDialog from "../../../../../../lib/helpers/shared/message/ConfirmCreateDialog";
import ConfirmEditDialog from "../../../../../../lib/helpers/shared/message/ConfirmEditDialog";
import type { ChannelForm, DeviceType, IDevice } from "../../core/model";
import type { DeviceDrawerMode } from "../../core/store";
import { useDeviceChannelsQuery } from "../../core/query";

const deviceTypes: DeviceType[] = ["mvr", "camera", "lightbar"];

type DeviceFormValues = {
    name: string;
    type: DeviceType;
    model: string;
    serialNo: string;
    firmware: string;
    encodingVersion: string;
    webVersion: string;
    pluginVersion: string;
    channelCount: string;
    hddCount: string;
    alarmInputCount: string;
    alarmOutputCount: string;
    channels: ChannelForm[];
};

type TextFieldName = Exclude<keyof DeviceFormValues, "type" | "channels">;

type Props = {
    open: boolean;
    mode: DeviceDrawerMode;
    device: IDevice | null;
    devices: IDevice[];
    onClose: () => void;
    onSave: (device: IDevice, channels: ChannelForm[]) => Promise<void>;
};

const NO_CHANNELS: ChannelForm[] = [];

const emptyValues: DeviceFormValues = {
    name: "",
    type: "camera",
    model: "",
    serialNo: "",
    firmware: "",
    encodingVersion: "",
    webVersion: "",
    pluginVersion: "",
    channelCount: "",
    hddCount: "",
    alarmInputCount: "",
    alarmOutputCount: "",
    channels: NO_CHANNELS,
};

const titles: Record<DeviceDrawerMode, string> = {
    create: "Create device",
    edit: "Edit device",
    view: "Device details",
};

const STREAM_PROTOCOL = /^(rtsp|rtsps|rtmp|http|https|ws|wss):\/\/\S+$/i;
const EMBEDDED_CREDENTIALS = /^[a-z]+:\/\/[^/@\s]+@/i;

const CreateDevicePage: React.FC<Props> = ({
    open,
    mode,
    device,
    devices,
    onClose,
    onSave,
}) => {
    const isEditing = mode === "edit";
    const readOnly = mode === "view";

    const [pendingDevice, setPendingDevice] = useState<IDevice | null>(null);
    const [pendingChannels, setPendingChannels] = useState<ChannelForm[]>([]);
    const [confirmCreateOpen, setConfirmCreateOpen] = useState(false);
    const [confirmEditOpen, setConfirmEditOpen] = useState(false);
    const [saving, setSaving] = useState(false);

    // Channels already saved for this device (subcollection devices/{key}/channels)
    const channelsQuery = useDeviceChannelsQuery(device?.key ?? "");
    const channelsReady = !device || channelsQuery.isSuccess;

    const savedChannels = useMemo<ChannelForm[]>(
        () =>
            (channelsQuery.data ?? []).map((c) => ({
                key: c.key,
                channelNumber: String(c.channelNumber),
                channelName: c.channelName ?? "",
                streamUrl: c.streamUrl ?? "",
                enabled: c.enabled,
            })),
        [channelsQuery.data],
    );

    const initialValues = useMemo<DeviceFormValues>(
        () =>
            device
                ? {
                    name: device.name ?? "",
                    type: device.type,
                    model: device.model ?? "",
                    serialNo: device.serialNo ?? "",
                    firmware: device.firmware ?? "",
                    encodingVersion: device.encodingVersion ?? "",
                    webVersion: device.webVersion ?? "",
                    pluginVersion: device.pluginVersion ?? "",
                    channelCount: device.channelCount == null ? "" : String(device.channelCount),
                    hddCount: device.hddCount == null ? "" : String(device.hddCount),
                    alarmInputCount:
                        device.alarmInputCount == null ? "" : String(device.alarmInputCount),
                    alarmOutputCount:
                        device.alarmOutputCount == null ? "" : String(device.alarmOutputCount),
                    channels: savedChannels,
                }
                : emptyValues,
        [device, savedChannels],
    );

    const validationSchema = useMemo(
        () =>
            Yup.object({
                name: Yup.string()
                    .trim()
                    .required("Device name is required")
                    .max(100, "Device name must be 100 characters or fewer"),
                type: Yup.string()
                    .oneOf(deviceTypes, "Select a valid device type")
                    .required("Device type is required"),
                model: Yup.string()
                    .trim()
                    .required("Model is required")
                    .max(100, "Model must be 100 characters or fewer"),
                serialNo: Yup.string()
                    .trim()
                    .max(100, "Serial number must be 100 characters or fewer")
                    .test(
                        "unique-serial-number",
                        "This serial number is already in use",
                        (value) =>
                            !value ||
                            !devices.some(
                                (item) =>
                                    item.key !== device?.key &&
                                    (item.serialNo ?? "").toLowerCase() ===
                                    value.trim().toLowerCase(),
                            ),
                    ),
                firmware: Yup.string().max(100, "Firmware must be 100 characters or fewer"),
                encodingVersion: Yup.string().max(100, "Encoding version must be 100 characters or fewer"),
                webVersion: Yup.string().max(100, "Web version must be 100 characters or fewer"),
                pluginVersion: Yup.string().max(100, "Plugin version must be 100 characters or fewer"),
                channelCount: Yup.string().matches(/^\d*$/, "Enter a whole number"),
                hddCount: Yup.string().matches(/^\d*$/, "Enter a whole number"),
                alarmInputCount: Yup.string().matches(/^\d*$/, "Enter a whole number"),
                alarmOutputCount: Yup.string().matches(/^\d*$/, "Enter a whole number"),
                channels: Yup.array().of(
                    Yup.object({
                        key: Yup.string(),
                        channelName: Yup.string()
                            .trim()
                            .required("Channel name is required")
                            .max(100, "100 characters or fewer"),
                        streamUrl: Yup.string()
                            .trim()
                            .max(500, "500 characters or fewer")
                            .test(
                                "valid-url",
                                "Use rtsp://, rtmp://, http(s):// or ws(s)://",
                                (v) => !v || STREAM_PROTOCOL.test(v),
                            )
                            .test(
                                "no-credentials",
                                "Don't put a username or password in the URL",
                                (v) => !v || !EMBEDDED_CREDENTIALS.test(v),
                            ),
                        enabled: Yup.boolean().required(),
                    }),
                ),
            }),
        [device?.key, devices],
    );

    const formik = useFormik<DeviceFormValues>({
        initialValues,
        validationSchema,
        onSubmit: (values, { setSubmitting }) => {
            const nextDevice: IDevice = {
                key: device?.key ?? "",
                name: values.name.trim(),
                type: values.type,
                model: values.model.trim(),
                serialNo: values.serialNo.trim(),
                firmware: values.firmware.trim(),
                encodingVersion: values.encodingVersion.trim(),
                webVersion: values.webVersion.trim(),
                pluginVersion: values.pluginVersion.trim(),
                channelCount: values.channelCount ? Number(values.channelCount) : null,
                hddCount: values.hddCount ? Number(values.hddCount) : null,
                alarmInputCount: values.alarmInputCount ? Number(values.alarmInputCount) : null,
                alarmOutputCount: values.alarmOutputCount ? Number(values.alarmOutputCount) : null,
                activated: device?.activated ?? false,
                createdAt: device?.createdAt,
                updatedAt: device?.updatedAt,
                createdBy: device?.createdBy,
                updatedBy: device?.updatedBy,
            };
            setPendingDevice(nextDevice);
            setPendingChannels(
                values.channels.map((c, i) => ({ ...c, channelNumber: String(i + 1) })),
            );
            if (isEditing) setConfirmEditOpen(true);
            else setConfirmCreateOpen(true);
            setSubmitting(false);
        },
    });

    const resetForm = formik.resetForm;
    useEffect(() => {
        if (open) resetForm({ values: initialValues });
    }, [open, initialValues, resetForm]);

    const closeConfirmation = () => {
        setPendingDevice(null);
        setPendingChannels([]);
        setConfirmCreateOpen(false);
        setConfirmEditOpen(false);
    };

    const confirmSave = async () => {
        if (!pendingDevice) return;
        setSaving(true);
        try {
            await onSave(pendingDevice, pendingChannels);
            closeConfirmation();
            onClose();
        } catch (error) {
            console.error("Save device failed", error);
        } finally {
            setSaving(false);
        }
    };

    const fieldProps = (field: keyof DeviceFormValues) => {
        const error = formik.errors[field];
        const message = typeof error === "string" ? error : undefined;

        return {
            validationState:
                formik.touched[field] && error ? ("error" as const) : ("none" as const),
            validationMessage: formik.touched[field] ? message : undefined,
        };
    };

    const textField = (
        name: TextFieldName,
        label: string,
        options: {
            required?: boolean;
            placeholder?: string;
            autoFocus?: boolean;
            numeric?: boolean;
        } = {},
    ) => (
        <Field label={label} required={options.required} {...fieldProps(name)}>
            <Input
                autoFocus={options.autoFocus && !readOnly}
                disabled={readOnly}
                appearance="outline"
                size="large"
                type={options.numeric ? "number" : "text"}
                value={formik.values[name]}
                placeholder={options.placeholder ?? label}
                onChange={(_, data) => formik.setFieldValue(name, data.value)}
                onBlur={() => formik.setFieldTouched(name, true)}
            />
        </Field>
    );

    /* ----------------------------- Channels ----------------------------- */

    const channelFieldProps = (index: number, field: keyof ChannelForm) => {
        const errors = formik.errors.channels;
        const touched = formik.touched.channels;
        const error = Array.isArray(errors)
            ? (errors[index] as FormikErrors<ChannelForm> | undefined)?.[field]
            : undefined;
        const wasTouched = Array.isArray(touched)
            ? (touched[index] as FormikTouched<ChannelForm> | undefined)?.[field]
            : undefined;

        return {
            validationState: wasTouched && error ? ("error" as const) : ("none" as const),
            validationMessage: wasTouched && typeof error === "string" ? error : undefined,
        };
    };

    const setChannel = (index: number, patch: Partial<ChannelForm>) =>
        formik.setFieldValue(
            "channels",
            formik.values.channels.map((c, i) => (i === index ? { ...c, ...patch } : c)),
        );

    const addChannel = () =>
        formik.setFieldValue("channels", [
            ...formik.values.channels,
            {
                key: "",
                channelNumber: String(formik.values.channels.length + 1),
                channelName: "",
                streamUrl: "",
                enabled: true,
            },
        ]);

    const removeChannel = (index: number) =>
        formik.setFieldValue(
            "channels",
            formik.values.channels.filter((_, i) => i !== index),
        );

    const channelsError =
        typeof formik.errors.channels === "string" ? formik.errors.channels : undefined;

    return (
        <>
            <OpenDrawer
                open={open}
                title={titles[mode]}
                titleIcon={<ServerRegular />}
                width={720}
                className="user-form-drawer device-form-drawer"
                onClose={onClose}
                footer={
                    readOnly ? (
                        <CustomBtn type="cancel" label="Close" onClick={onClose} size="medium" />
                    ) : (
                        <>
                            <CustomBtn
                                type="cancel"
                                label="Cancel"
                                onClick={onClose}
                                size="medium"
                            />
                            <CustomBtn
                                type="submit"
                                label={isEditing ? "Save changes" : "Create device"}
                                form="device-form"
                                disabled={
                                    !formik.dirty || !formik.isValid || saving || !channelsReady
                                }
                                loading={saving}
                                size="medium"
                            />
                        </>
                    )
                }
            >
                <form
                    id="device-form"
                    className="user-form device-form"
                    noValidate
                    onSubmit={formik.handleSubmit}
                >
                    <div className="device-form-fields">
                        {textField("name", "Device name", { required: true })}
                        {textField("model", "Model", { required: true })}

                        <Field label="Device type" required {...fieldProps("type")}>
                            <Dropdown
                                aria-label="Device type"
                                disabled={readOnly}
                                appearance="outline"
                                size="large"
                                value={formik.values.type.toUpperCase()}
                                selectedOptions={[formik.values.type]}
                                onOptionSelect={(_, data) =>
                                    formik.setFieldValue("type", data.optionValue ?? "camera")
                                }
                                onBlur={() => formik.setFieldTouched("type", true)}
                            >
                                {deviceTypes.map((type) => (
                                    <Option key={type} value={type} text={type.toUpperCase()}>
                                        {type.toUpperCase()}
                                    </Option>
                                ))}
                            </Dropdown>
                        </Field>

                        {textField("serialNo", "Serial number")}
                        {textField("firmware", "Firmware Version")}
                        {textField("encodingVersion", "Encoding Version")}
                        {textField("webVersion", "Web Version")}
                        {textField("pluginVersion", "Plugin Version")}
                        {textField("channelCount", "Channel Number", { numeric: true })}
                        {textField("hddCount", "HDD Number", { numeric: true })}
                        {textField("alarmInputCount", "Number of Alarm Input", { numeric: true })}
                        {textField("alarmOutputCount", "Number of Alarm Output", { numeric: true })}
                    </div>

                    <div className="channel-section-header">
                        <div className="channel-section-title">
                            <VideoRegular fontSize={20} />
                            <h3>Stream channels</h3>
                            <span className="channel-count">{formik.values.channels.length}</span>
                        </div>

                        {!readOnly && (
                            <CustomBtn
                                label="Add Channel"
                                size="small"
                                icon={<AddRegular />}
                                disabled={!channelsReady}
                                onClick={addChannel}
                            />
                        )}
                    </div>

                    {device && !channelsQuery.isSuccess && (
                        <p className="device-form-hint">Loading channels…</p>
                    )}

                    {channelsReady && formik.values.channels.length === 0 && (
                        <div className="channel-empty">
                            <VideoRegular fontSize={28} />
                            <p>No channels yet</p>
                            {!readOnly && <span>Click "Add channel" to configure a stream.</span>}
                        </div>
                    )}

                    {formik.values.channels.map((channel, index) => (
                        <div
                            className={`channel-card ${channel.enabled ? "" : "channel-card--disabled"}`}
                            key={channel.key || `new-${index}`}
                        >
                            <div className="channel-card-header">
                                <div className="channel-card-title">
                                    <span className="channel-badge">CH {index + 1}</span>
                                    <span className="channel-card-name">
                                        {channel.channelName.trim() || "Untitled channel"}
                                    </span>
                                </div>

                                <div className="channel-card-actions">
                                    <Switch
                                        disabled={readOnly}
                                        checked={channel.enabled}
                                        label={channel.enabled ? "Enabled" : "Disabled"}
                                        onChange={(_, d) => setChannel(index, { enabled: d.checked })}
                                    />
                                    {!readOnly && (
                                        <Button
                                            appearance="subtle"
                                            size="small"
                                            icon={<DeleteRegular />}
                                            aria-label={`Remove channel ${index + 1}`}
                                            onClick={() => removeChannel(index)}
                                        />
                                    )}
                                </div>
                            </div>

                            <div className="channel-card-grid">
                                <Field
                                    label="Channel name"
                                    required
                                    {...channelFieldProps(index, "channelName")}
                                >
                                    <Input
                                        disabled={readOnly}
                                        appearance="outline"
                                        size="large"
                                        placeholder="Front camera"
                                        value={channel.channelName}
                                        onChange={(_, d) =>
                                            setChannel(index, { channelName: d.value })
                                        }
                                        onBlur={() =>
                                            formik.setFieldTouched(`channels.${index}.channelName`, true)
                                        }
                                    />
                                </Field>

                                <Field
                                    label="Stream URL"
                                    hint="Address Stream URL"
                                    {...channelFieldProps(index, "streamUrl")}
                                >
                                    <Input
                                        disabled={readOnly}
                                        appearance="outline"
                                        size="large"
                                        placeholder="http://192.168.1.100:554/Streaming/Channels/101"
                                        value={channel.streamUrl}
                                        onChange={(_, d) =>
                                            setChannel(index, { streamUrl: d.value })
                                        }
                                        onBlur={() =>
                                            formik.setFieldTouched(`channels.${index}.streamUrl`, true)
                                        }
                                    />
                                </Field>
                            </div>
                        </div>
                    ))}

                    {channelsError && <p className="device-form-error">{channelsError}</p>}
                </form>
            </OpenDrawer>

            <ConfirmCreateDialog
                open={confirmCreateOpen}
                title="device"
                name={pendingDevice?.name}
                onConfirm={confirmSave}
                onCancel={closeConfirmation}
            />
            <ConfirmEditDialog
                open={confirmEditOpen}
                title="device"
                name={pendingDevice?.name}
                onConfirm={confirmSave}
                onCancel={closeConfirmation}
            />
        </>
    );
};

export default CreateDevicePage;