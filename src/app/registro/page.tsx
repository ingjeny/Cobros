import Link from "next/link";
import { redirect } from "next/navigation";
import { getSesion } from "@/lib/sesion";
import { FormRegistro } from "../login/form";
import { Marca } from "@/components/marca";

export const metadata = { title: "Crear cuenta" };

export default async function RegistroPage() {
  if (await getSesion()) redirect("/hoy");
  if (process.env.PERMITIR_REGISTRO === "false") redirect("/login");
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <Marca className="mb-6 justify-center" />
        <div className="tarjeta p-6">
          <h1 className="text-xl font-bold">Crear cuenta</h1>
          <p className="mb-4 text-sm text-suave">Serás el administrador. Después puedes agregar cobradores.</p>
          <FormRegistro />
        </div>
        <p className="mt-4 text-center text-sm text-suave">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="font-semibold text-marca-600 hover:underline">
            Entrar
          </Link>
        </p>
      </div>
    </main>
  );
}
