/** @param {{ email: string }} props */
export const ProfileEmail = ({ email }) => {
  return (
    <div className="bg-card rounded-panel shadow-panel flex flex-col gap-2 border p-5">
      <p className="font-650 text-sm leading-none">Email</p>
      <p className="text-sm wrap-anywhere">{email}</p>
      <p className="text-muted-foreground text-sm">
        Your sign-in codes are sent here.
      </p>
    </div>
  );
};
