import { ReminderTabs } from "./reminder-tabs";

export default function RemindersLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ReminderTabs />
      {children}
    </>
  );
}
