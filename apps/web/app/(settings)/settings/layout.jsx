import { SidebarProvider } from "@workspace/ui/components/sidebar";

import { SettingsPageHeader } from "@/app/(settings)/_components/settings-page-header";
import { SettingsSidebar } from "@/app/(settings)/_components/settings-sidebar";

const SettingsLayout = ({ children }) => {
  return (
    <SidebarProvider
      defaultOpen={true}
      className="h-svh max-h-svh overflow-hidden"
    >
      <SettingsSidebar />
      <div className="flex-1 overflow-y-auto">
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-20">
          <SettingsPageHeader />
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
};

export default SettingsLayout;
