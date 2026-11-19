import { logout } from "@/lib/auth/actions";

export function LogoutButton() {
  return (
    <form action={logout}>
      <button type="submit" className="rounded-lg border px-3 py-1 font-medium transition-colors hover:bg-gray-100">
        Log out
      </button>
    </form>
  );
}
