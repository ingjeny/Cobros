import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSesion } from "@/lib/sesion";
import { enlaceWhatsapp, fecha, pesos } from "@/lib/formato";
import { Barra, Dato, Encabezado, EtiquetaEstado, Insignia } from "@/components/basicos";
import type { Cliente, Prestamo } from "@/lib/tipos";

export const metadata = { title: "Cliente" };

export default async function ClientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireSesion();
  const [{ data: c }, { data: prestamos }] = await Promise.all([
    supabase.from("clientes").select("*, ruta:rutas(nombre)").eq("id", id).maybeSingle(),
    supabase.from("prestamos").select("*").eq("cliente_id", id).order("created_at", { ascending: false }),
  ]);
  if (!c) notFound();
  const cliente = c as Cliente & { ruta: { nombre: string } | null };
  const lista = (prestamos ?? []) as Prestamo[];
  const wa = enlaceWhatsapp(cliente.whatsapp ?? cliente.telefono);
  const pagados = lista.filter((p) => p.estado === "pagado").length;

  return (
    <>
      <Encabezado
        titulo={cliente.nombre}
        subtitulo={[cliente.documento && `CC ${cliente.documento}`, cliente.ruta?.nombre].filter(Boolean).join(" · ")}
        volver="/clientes"
        accion={
          <div className="flex gap-2">
            <Link href={`/clientes/${id}/editar`} className="btn-secundario">
              Editar
            </Link>
            <Link href={`/prestamos/nuevo?cliente=${id}`} className="btn-primario">
              + Préstamo
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="tarjeta space-y-3 lg:col-span-1">
          <div className="flex flex-wrap gap-2">
            <Insignia>{cliente.calificacion}</Insignia>
            <Insignia color="verde">{pagados} pagado{pagados === 1 ? "" : "s"}</Insignia>
          </div>
          {cliente.telefono && (
            <p>
              <span className="text-suave">Tel: </span>
              <a href={`tel:${cliente.telefono}`} className="font-medium text-marca-600">
                {cliente.telefono}
              </a>
            </p>
          )}
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="btn-secundario w-full">
              Escribir por WhatsApp
            </a>
          )}
          {cliente.direccion && <p><span className="text-suave">Dirección: </span>{cliente.direccion}</p>}
          {cliente.negocio && <p><span className="text-suave">Negocio: </span>{cliente.negocio}</p>}
          {cliente.referencias && <p className="whitespace-pre-line"><span className="text-suave">Referencias: </span>{cliente.referencias}</p>}
          {cliente.notas && <p className="whitespace-pre-line"><span className="text-suave">Notas: </span>{cliente.notas}</p>}
          <p className="text-xs text-suave">Cliente desde {fecha(cliente.created_at)}</p>
        </div>

        <div className="space-y-3 lg:col-span-2">
          <h2 className="font-semibold">Préstamos</h2>
          {lista.length === 0 && <div className="tarjeta text-suave">Este cliente no tiene préstamos todavía.</div>}
          {lista.map((p) => (
            <Link key={p.id} href={`/prestamos/${p.id}`} className="tarjeta block space-y-3 hover:border-marca-500">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{pesos(p.monto)}</span>
                <EtiquetaEstado estado={p.estado} />
              </div>
              <div className="grid grid-cols-3 gap-2 text-sm">
                <Dato etiqueta="Total" valor={pesos(p.total_pagar)} />
                <Dato etiqueta="Pagado" valor={pesos(p.pagado)} />
                <Dato etiqueta="Saldo" valor={pesos(p.total_pagar - p.pagado)} />
              </div>
              <Barra valor={p.pagado} total={p.total_pagar} />
              <p className="text-xs text-suave">
                {p.num_cuotas} cuotas {p.frecuencia}s · desde {fecha(p.fecha_inicio)}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
