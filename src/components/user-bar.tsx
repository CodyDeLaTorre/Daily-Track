import { IdleTimeout } from "./idle-timeout";
import { LogoutButton } from "./logout-button";

export function UserBar({ name }: { name: string }) {
  return (
    <div className="flex items-center justify-between">
      <p className="font-medium">{name}</p>
      <LogoutButton />
      <IdleTimeout />
    </div>
  );
}
