import "server-only";

import { headers } from "next/headers";
import { userAgentFromString } from "next/server";

export async function getDeviceInfo() {
  const requestHeaders = await headers();
  const userAgent = requestHeaders.get("user-agent");

  if (!userAgent) {
    return {
      deviceType: null,
      browser: null,
      operatingSystem: null,
    };
  }

  const { browser, os, device } = userAgentFromString(userAgent);

  return {
    deviceType: device.type === "tablet" || device.type === "mobile" ? device.type : null,
    browser: browser.name ?? null,
    operatingSystem: os.name ?? null,
  };
}
