import Link from "next/link";
import { requireSesion } from "@/lib/sesion";
import { Encabezado, Insignia, Vacio } from "@/components/basicos";
import type { Calificacion } from "@/lib/tipos";

export const metadata = { title: "Clientes" };

const COLOR: Record<Calificacion, "gris" | "verde" | "ambar" | "rojo"> = {
  nuevo: "gris",
  bueno: "verde",
  regular: "ambar",
  moroso: "rojo",
};

export default async function ClientesPage({ searchParams }: { searchParams: Promise<{ q?: string; ruta?: string }> }) {
  const { supabase } = await requireSesion();
  const { q, ruta } = await searchParams;

  let consulta = supabase
    .from("clientes")
    .select("id, nombre, documento, telefono, direccion, negocio, calificacion, ruta:rutas(nombre), prestamos(estado)")
    .eq("activo", true)
    .order("nombre")
    .limit(300);
  if (ruta) consulta = consulta.eq("ruta_id", ruta);
  if (q) {
    const t = q.replace(/[%,()]/g, " ").trim();
    consulta = consulta.or(`nombre.ilike.%${t}%,documento.ilike.%${t}%,telefono.ilike.%${t}%,direccion.ilike.%${t}%`);
  }

  const [{ data: clientes }, { data: rutas }] = await Promise.all([
    consulta,
    supabase.from("rutas").select("id, nombre").order("nombre"),
  ]);

  return (
    <>
      <Encabezado
        titulo="Clientes"
        subtitulo={`${clientes?.length ?? 0} clientes`}
        accion={
          <Link href="/clientes/nuevo" className="btn-primario">
            + Nuevo
          </Link>
        }
      />
      <form className="mb-4 flex flex-col gap-2 sm:flex-row">
        <input name="q" defaultValue={q} className="campo" placeholder="Buscar por nombre, cédula, teléfono o dirección" />
        {(rutas?.length ?? 0) > 1 && (
          <select name="ruta" defaultValue={ruta ?? ""} className="campo sm:w-48">
            <option value="">Todas las rutas</option>
            {rutas!.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre}
              </option>
            ))}
          </select>
        )}
        <button className="btn-secundario">Buscar</button>
      </form>

      {!clientes?.length ? (
        <Vacio>
          No hay clientes{q ? " con esa búsqueda" : ""}.{" "}
          <Link href="/clientes/nuevo" className="font-semibold text-marca-600">
            Agregar cliente
          </Link>
        </Vacio>
      ) : (
        <ul className="tarjeta divide-y divide-borde p-0">
          {clientes.map((c) => {
            const activos = (c.prestamos as { estado: string }[]).filter((p) => p.estado === "activo").length;
            const rutaNombre = (c.ruta as unknown as { nombre: string } | null)?.nombre;
            return (
              <li key={c.id}>
                <Link href={`/clientes/${c.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-fondo">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{c.nombre}</p>
                    <p className="truncate text-sm text-suave">
                      {[c.documento, c.telefono, c.direccion, rutaNombre].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Insignia color={COLOR[c.calificacion as Calificacion]}>{c.calificacion}</Insignia>
                    {activos > 0 && <span className="text-xs text-suave">{activos} préstamo{activos > 1 ? "s" : ""} activo{activos > 1 ? "s" : ""}</span>}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
