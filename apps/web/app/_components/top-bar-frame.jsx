/**
 * @param {{ children: import("react").ReactNode }} props
 */
export const TopBarFrame = ({ children }) => {
  return (
    <header className="flex h-[76px] items-center justify-between gap-[10px] px-[28px] max-md:px-[14px]">
      {children}
    </header>
  );
};
