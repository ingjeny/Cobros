import Link from "next/link";
import { requireSesion } from "@/lib/sesion";
import { fecha, pesos } from "@/lib/formato";
import { Barra, Encabezado, EtiquetaEstado, Vacio } from "@/components/basicos";
import type { EstadoPrestamo, Prestamo } from "@/lib/tipos";

export const metadata = { title: "Préstamos" };

const FILTROS: { valor: EstadoPrestamo | "todos"; etiqueta: string }[] = [
  { valor: "activo", etiqueta: "Activos" },
  { valor: "pendiente", etiqueta: "Por aprobar" },
  { valor: "pagado", etiqueta: "Pagados" },
  { valor: "anulado", etiqueta: "Anulados" },
  { valor: "todos", etiqueta: "Todos" },
];

export default async function PrestamosPage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { supabase } = await requireSesion();
  const { estado = "activo" } = await searchParams;

  let consulta = supabase
    .from("prestamos")
    .select("*, cliente:clientes(nombre)")
    .order("created_at", { ascending: false })
    .limit(300);
  if (estado !== "todos") consulta = consulta.eq("estado", estado);

  const [{ data }, { count: pendientes }] = await Promise.all([
    consulta,
    supabase.from("prestamos").select("id", { count: "exact", head: true }).eq("estado", "pendiente"),
  ]);
  const prestamos = (data ?? []) as (Prestamo & { cliente: { nombre: string } })[];
  const cartera = prestamos.filter((p) => p.estado === "activo").reduce((s, p) => s + p.total_pagar - p.pagado, 0);

  return (
    <>
      <Encabezado
        titulo="Préstamos"
        subtitulo={estado === "activo" ? `Cartera por cobrar: ${pesos(cartera)}` : undefined}
        accion={
          <Link href="/clientes" className="btn-primario">
            + Préstamo
          </Link>
        }
      />
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTROS.map((f) => (
          <Link
            key={f.valor}
            href={`/prestamos?estado=${f.valor}`}
            className={"shrink-0 rounded-full px-3 py-1.5 text-sm font-medium " + (estado === f.valor ? "bg-marca-600 text-white" : "border border-borde bg-superficie text-suave")}
          >
            {f.etiqueta}
            {f.valor === "pendiente" && (pendientes ?? 0) > 0 && ` (${pendientes})`}
          </Link>
        ))}
      </div>

      {prestamos.length === 0 ? (
        <Vacio>No hay préstamos en esta lista.</Vacio>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {prestamos.map((p) => (
            <li key={p.id}>
              <Link href={`/prestamos/${p.id}`} className="tarjeta block space-y-2 hover:border-marca-500">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold">{p.cliente?.nombre}</span>
                  <EtiquetaEstado estado={p.estado} />
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-suave">
                    {pesos(p.monto)} · {p.num_cuotas} {p.frecuencia}
                  </span>
                  <span className="font-semibold">saldo {pesos(p.total_pagar - p.pagado)}</span>
                </div>
                <Barra valor={p.pagado} total={p.total_pagar} />
                <p className="text-xs text-suave">Creado {fecha(p.created_at)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
