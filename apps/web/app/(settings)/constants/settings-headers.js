import { APP_NAME } from "@workspace/config";

export const SETTINGS_HEADERS = {
  profile: {
    title: "Profile",
    description: "Manage your personal information and preferences",
  },
  appearance: {
    title: "Appearance",
    description: `Choose how ${APP_NAME} looks on this device`,
  },
  account: {
    title: "Account",
    description: "Rename or delete this account",
  },
};

/** @param {string} pathname */
export function getSettingsBasePath(pathname) {
  return pathname.split("/")[3] || "";
}

/** @param {string} basePath */
export function resolveSettingsHeader(basePath) {
  return (
    SETTINGS_HEADERS[basePath] ?? {
      title: basePath.charAt(0).toUpperCase() + basePath.slice(1),
      description: "",
    }
  );
}
