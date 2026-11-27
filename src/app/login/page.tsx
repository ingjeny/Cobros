import Link from "next/link";
import { redirect } from "next/navigation";
import { getSesion } from "@/lib/sesion";
import { FormLogin } from "./form";
import { Marca } from "@/components/marca";

export const metadata = { title: "Entrar" };

export default async function LoginPage() {
  if (await getSesion()) redirect("/hoy");
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <Marca className="mb-6 justify-center" />
        <div className="tarjeta p-6">
          <h1 className="mb-4 text-xl font-bold">Entrar</h1>
          <FormLogin />
        </div>
        {process.env.PERMITIR_REGISTRO !== "false" && (
          <p className="mt-4 text-center text-sm text-suave">
            ¿Negocio nuevo?{" "}
            <Link href="/registro" className="font-semibold text-marca-600 hover:underline">
              Crear cuenta
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
