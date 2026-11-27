import Link from "next/link";
import { requireSesion } from "@/lib/sesion";
import { fechaLarga, pesos } from "@/lib/formato";
import { Barra, Encabezado } from "@/components/basicos";
import { ListaDia } from "./lista";
import type { ItemListaDia, Ruta } from "@/lib/tipos";

export const metadata = { title: "Cobros de hoy" };

export default async function HoyPage({ searchParams }: { searchParams: Promise<{ ruta?: string }> }) {
  const { supabase, hoy, esAdmin } = await requireSesion();
  const { ruta } = await searchParams;

  const [{ data: rutas }, { data: lista, error }] = await Promise.all([
    supabase.from("rutas").select("id, nombre, cobrador_id, activa").eq("activa", true).order("nombre"),
    supabase.rpc("lista_dia", { p_ruta: ruta || null }),
  ]);
  const items = (lista ?? []) as ItemListaDia[];
  const misRutas = (rutas ?? []) as Ruta[];

  const esperado = items.reduce((s, i) => s + i.cuota_hoy + i.atrasado + i.pagado_hoy, 0);
  const cobrado = items.reduce((s, i) => s + i.pagado_hoy, 0);

  return (
    <>
      <Encabezado
        titulo="Cobros de hoy"
        subtitulo={fechaLarga(hoy)}
        accion={
          <Link href="/clientes/nuevo" className="btn-primario">
            + Cliente
          </Link>
        }
      />

      {misRutas.length > 1 && (
        <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
          <Link href="/hoy" className={"shrink-0 rounded-full px-3 py-1.5 text-sm font-medium " + (!ruta ? "bg-texto text-fondo" : "border border-borde bg-superficie text-suave")}>
            Todas las rutas
          </Link>
          {misRutas.map((r) => (
            <Link
              key={r.id}
              href={`/hoy?ruta=${r.id}`}
              className={"shrink-0 rounded-full px-3 py-1.5 text-sm font-medium " + (ruta === r.id ? "bg-texto text-fondo" : "border border-borde bg-superficie text-suave")}
            >
              {r.nombre}
            </Link>
          ))}
        </div>
      )}

      <div className="tarjeta mb-4">
        <div className="mb-2 flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-suave">Cobrado</p>
            <p className="text-2xl font-bold">{pesos(cobrado)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-suave">Por cobrar (con atrasos)</p>
            <p className="text-lg font-semibold text-suave">{pesos(esperado)}</p>
          </div>
        </div>
        <Barra valor={cobrado} total={esperado} />
      </div>

      {error && <p className="tarjeta mb-3 text-red-600">Error cargando la lista: {error.message}</p>}

      {misRutas.length === 0 ? (
        <div className="tarjeta py-10 text-center text-suave">
          {esAdmin ? (
            <>
              Aún no tienes rutas.{" "}
              <Link href="/rutas" className="font-semibold text-marca-600">
                Crea la primera ruta
              </Link>{" "}
              para empezar.
            </>
          ) : (
            "No tienes rutas asignadas. Habla con el administrador."
          )}
        </div>
      ) : (
        <ListaDia items={items} mostrarRuta={!ruta && misRutas.length > 1} />
      )}
    </>
  );
}
