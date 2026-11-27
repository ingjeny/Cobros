import { requireAdmin } from "@/lib/sesion";
import { Encabezado } from "@/components/basicos";
import { FormRuta } from "./form";
import type { Ruta } from "@/lib/tipos";

export const metadata = { title: "Rutas" };

export default async function RutasPage() {
  const { supabase } = await requireAdmin();
  const [{ data: rutas }, { data: usuarios }, { data: clientes }] = await Promise.all([
    supabase.from("rutas").select("*").order("nombre"),
    supabase.from("usuarios").select("id, nombre, rol").eq("activo", true).order("nombre"),
    supabase.from("clientes").select("ruta_id").eq("activo", true),
  ]);
  const conteo = new Map<string, number>();
  (clientes ?? []).forEach((c) => conteo.set(c.ruta_id, (conteo.get(c.ruta_id) ?? 0) + 1));
  const personas = (usuarios ?? []).map((u) => ({ id: u.id as string, nombre: `${u.nombre}${u.rol === "admin" ? " (admin)" : ""}` }));

  return (
    <>
      <Encabezado titulo="Rutas" subtitulo="Cada ruta tiene sus clientes y la persona que cobra. Tú también puedes cobrar una ruta." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="tarjeta">
          <h2 className="mb-3 font-semibold">Nueva ruta</h2>
          <FormRuta personas={personas} />
        </div>
        {((rutas ?? []) as Ruta[]).map((r) => (
          <div key={r.id} className={"tarjeta " + (r.activa ? "" : "opacity-60")}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">{r.nombre}</h2>
              <span className="text-sm text-suave">{conteo.get(r.id) ?? 0} clientes</span>
            </div>
            <FormRuta ruta={r} personas={personas} />
          </div>
        ))}
      </div>
    </>
  );
}
