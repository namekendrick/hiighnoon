import { redirect } from "next/navigation";

import { settingsRoute } from "@/constants/routes";

const SettingsPage = () => {
  redirect(settingsRoute("profile"));
};

export default SettingsPage;
