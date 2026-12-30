export type DeviceInfo = {
  deviceType: 'mobile' | 'tablet' | null;
  browser: string | null;
  operatingSystem: string | null;
};

function label(value: string | undefined) {
  const normalized = value?.trim();
  return normalized && /^[\x20-\x7E]{1,80}$/.test(normalized)
    ? normalized
    : null;
}

export function parseDeviceInfo(
  browser?: string,
  os?: string,
  type?: string,
): DeviceInfo {
  return {
    deviceType: type === 'mobile' || type === 'tablet' ? type : null,
    browser: label(browser),
    operatingSystem: label(os),
  };
}
