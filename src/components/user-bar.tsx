import { IdleTimeout } from "./idle-timeout";
import { LogoutButton } from "./logout-button";

export function UserBar({ name }: { name: string }) {
  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-gray-600">
        Signed in as <span className="font-medium text-neutral-900">{name}</span>
      </p>
      <LogoutButton />
      <IdleTimeout />
    </div>
  );
}
