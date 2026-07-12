import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { LogoMark } from "@/components/logo";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/");

  return (
    <main className="flex-1 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex mb-3">
            <LogoMark size={64} />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">Վիտա Կլինիկա</h1>
          <p className="text-sm text-slate-500 mt-1">
            Կլինիկայի կառավարման համակարգ
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
