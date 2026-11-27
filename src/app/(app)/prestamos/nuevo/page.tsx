import Link from "next/link";
import { requireSesion } from "@/lib/sesion";
import { pesos } from "@/lib/formato";
import { Encabezado, Vacio } from "@/components/basicos";
import { FormPrestamo } from "./form";

export const metadata = { title: "Nuevo préstamo" };

export default async function NuevoPrestamoPage({ searchParams }: { searchParams: Promise<{ cliente?: string }> }) {
  const { supabase, empresa, hoy, esAdmin } = await requireSesion();
  const { cliente: clienteId } = await searchParams;

  if (!clienteId) {
    return (
      <>
        <Encabezado titulo="Nuevo préstamo" volver="/prestamos" />
        <Vacio>
          Elige primero el cliente.{" "}
          <Link href="/clientes" className="font-semibold text-marca-600">
            Ir a clientes
          </Link>
        </Vacio>
      </>
    );
  }

  const [{ data: cliente }, { data: festivos }, { data: activos }] = await Promise.all([
    supabase.from("clientes").select("id, nombre").eq("id", clienteId).maybeSingle(),
    supabase.from("festivos").select("fecha").gte("fecha", hoy),
    supabase.from("prestamos").select("id, total_pagar, pagado").eq("cliente_id", clienteId).eq("estado", "activo"),
  ]);
  if (!cliente) {
    return (
      <>
        <Encabezado titulo="Nuevo préstamo" volver="/clientes" />
        <Vacio>Cliente no encontrado.</Vacio>
      </>
    );
  }

  return (
    <>
      <Encabezado titulo="Nuevo préstamo" subtitulo={cliente.nombre} volver={`/clientes/${cliente.id}`} />
      {(activos?.length ?? 0) > 0 && (
        <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
          Ojo: este cliente ya tiene {activos!.length} préstamo(s) activo(s) con saldo de{" "}
          {pesos(activos!.reduce((s, p) => s + p.total_pagar - p.pagado, 0))}.
        </p>
      )}
      <FormPrestamo
        clienteId={cliente.id}
        empresa={empresa}
        hoy={hoy}
        festivos={(festivos ?? []).map((f) => f.fecha as string)}
        esAdmin={esAdmin}
        requiereAprobacion={!esAdmin && empresa.prestamos_requieren_aprobacion}
      />
    </>
  );
}
