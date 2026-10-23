import {
  SidebarProvider,
  SidebarTrigger,
} from "@workspace/ui/components/sidebar";

import { SettingsPageHeader } from "@/app/(settings)/_components/settings-page-header";
import { SettingsSidebar } from "@/app/(settings)/_components/settings-sidebar";

const SettingsLayout = ({ children }) => {
  return (
    <SidebarProvider
      defaultOpen={true}
      className="h-svh max-h-svh overflow-hidden"
    >
      <SettingsSidebar />
      <div className="relative flex-1 overflow-y-auto">
        <SidebarTrigger className="absolute top-4 left-1 md:hidden" />
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-20">
          <SettingsPageHeader />
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
};

export default SettingsLayout;
