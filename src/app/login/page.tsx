import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-4">
      <div className="text-center">
        <h1 className="text-3xl font-bold">DailyTrack</h1>
        <p className="text-gray-600">Sign in to your account</p>
      </div>
      <LoginForm />
    </main>
  );
}
