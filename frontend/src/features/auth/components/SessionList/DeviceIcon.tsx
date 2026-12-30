type Props = {
  deviceType: string | null;
  operatingSystem: string | null;
  current: boolean;
};
export function DeviceIcon({ deviceType, operatingSystem, current }: Props) {
  const os = operatingSystem ?? "";
  const kind =
    deviceType === "tablet" || /ipad/i.test(os)
      ? "Tablet"
      : deviceType === "mobile" || /^(iOS|iPhone OS|Windows Phone)$/i.test(os)
        ? "Phone"
        : /^(Windows|Mac OS|macOS|Linux|Chrome OS|Chromium OS|Ubuntu|Fedora|Debian)$/i.test(
              os,
            )
          ? "Computer"
          : "Device";
  return (
    <span
      className={
        "inline-flex size-10 shrink-0 items-center justify-center rounded-full " +
        (current ? "bg-wash text-accent" : "bg-canvas text-muted")
      }
    >
      <svg
        role="img"
        aria-label={kind}
        width="23"
        height="23"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {kind === "Computer" ? (
          <>
            <rect x="2" y="3.5" width="20" height="13.5" rx="2" />
            <path d="M12 17v3.5M7 20.5h10" />
          </>
        ) : kind === "Tablet" ? (
          <>
            <rect x="2" y="4" width="20" height="16" rx="2.5" />
            <path d="M19 11v2" />
          </>
        ) : kind === "Phone" ? (
          <>
            <rect x="6" y="2" width="12" height="20" rx="2.5" />
            <path d="M11 18.5h2" />
          </>
        ) : (
          <>
            <rect x="3" y="3" width="18" height="18" rx="4" />
            <path d="M9 9a3 3 0 1 1 4 2.83c-.7.3-1 .7-1 1.67M12 17h.01" />
          </>
        )}
      </svg>
    </span>
  );
}
