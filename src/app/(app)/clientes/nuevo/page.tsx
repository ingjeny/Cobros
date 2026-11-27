import Link from "next/link";
import { requireSesion } from "@/lib/sesion";
import { Encabezado, Vacio } from "@/components/basicos";
import { FormCliente } from "../form";

export const metadata = { title: "Nuevo cliente" };

export default async function NuevoClientePage() {
  const { supabase, esAdmin } = await requireSesion();
  const { data: rutas } = await supabase.from("rutas").select("id, nombre").eq("activa", true).order("nombre");
  return (
    <>
      <Encabezado titulo="Nuevo cliente" volver="/clientes" />
      {!rutas?.length ? (
        <Vacio>
          Primero necesitas una ruta.{" "}
          {esAdmin ? (
            <Link href="/rutas" className="font-semibold text-marca-600">
              Crear ruta
            </Link>
          ) : (
            "Pídele al administrador que te asigne una."
          )}
        </Vacio>
      ) : (
        <FormCliente rutas={rutas} />
      )}
    </>
  );
}
