import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-4">
      <div className="text-center">
        <h1 className="text-3xl font-bold">Reset your password</h1>
        <p className="text-gray-600">We&apos;ll send you a link to set a new one.</p>
      </div>
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <ForgotPasswordForm />
      </div>
    </main>
  );
}
