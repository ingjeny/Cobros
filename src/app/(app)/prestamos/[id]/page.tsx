import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSesion } from "@/lib/sesion";
import { fecha, horaCorta, pesos } from "@/lib/formato";
import { FRECUENCIAS } from "@/lib/calculo";
import { Barra, Dato, Encabezado, EtiquetaEstado } from "@/components/basicos";
import { Cobro } from "@/components/cobro";
import { AccionesPrestamo, BotonAnularPago } from "./acciones";
import type { CuotaRow, Pago, Prestamo } from "@/lib/tipos";

export const metadata = { title: "Préstamo" };

export default async function PrestamoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, esAdmin, hoy, empresa } = await requireSesion();

  const [{ data: p }, { data: cuotas }, { data: pagos }, { data: noPagos }, { data: usuarios }] = await Promise.all([
    supabase.from("prestamos").select("*, cliente:clientes(id, nombre, telefono, whatsapp)").eq("id", id).maybeSingle(),
    supabase.from("cuotas").select("*").eq("prestamo_id", id).order("numero"),
    supabase.from("pagos").select("*").eq("prestamo_id", id).order("fecha_hora", { ascending: false }),
    supabase.from("no_pagos").select("*").eq("prestamo_id", id).order("fecha_hora", { ascending: false }).limit(20),
    supabase.from("usuarios").select("id, nombre"),
  ]);
  if (!p) notFound();

  const prestamo = p as Prestamo & { cliente: { id: string; nombre: string; telefono: string | null; whatsapp: string | null } };
  const listaCuotas = (cuotas ?? []) as CuotaRow[];
  const listaPagos = (pagos ?? []) as Pago[];
  const nombreDe = new Map((usuarios ?? []).map((u) => [u.id, u.nombre as string]));

  const saldo = prestamo.total_pagar - prestamo.pagado;
  const vencidas = listaCuotas.filter((c) => c.fecha <= hoy && c.estado !== "pagada");
  const porCobrarHoy = vencidas.reduce((s, c) => s + c.valor - c.pagado, 0);
  const siguiente = listaCuotas.find((c) => c.estado !== "pagada");
  const atrasadas = listaCuotas.filter((c) => c.fecha < hoy && c.estado !== "pagada").length;

  return (
    <>
      <Encabezado
        titulo={prestamo.cliente.nombre}
        subtitulo={
          <span className="inline-flex items-center gap-2">
            Préstamo de {pesos(prestamo.monto)} <EtiquetaEstado estado={prestamo.estado} />
          </span>
        }
        volver={`/clientes/${prestamo.cliente.id}`}
        accion={esAdmin ? <AccionesPrestamo prestamoId={id} estado={prestamo.estado} tienePagos={listaPagos.some((x) => !x.anulado)} /> : undefined}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="tarjeta space-y-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Dato etiqueta="Saldo" valor={pesos(saldo)} destacado />
              <Dato etiqueta="Pagado" valor={pesos(prestamo.pagado)} />
              <Dato etiqueta="Total" valor={pesos(prestamo.total_pagar)} />
              <Dato etiqueta="Atrasadas" valor={<span className={atrasadas ? "text-red-600" : ""}>{atrasadas}</span>} />
            </div>
            <Barra valor={prestamo.pagado} total={prestamo.total_pagar} />
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-borde pt-4 text-sm sm:grid-cols-3">
              <Dato etiqueta="Entregado" valor={pesos(prestamo.entregado)} />
              <Dato
                etiqueta="Interés"
                valor={`${pesos(prestamo.interes)} (${Number(prestamo.porcentaje)}%${prestamo.tipo_interes === "periodo" ? " mensual" : ""})`}
              />
              <Dato
                etiqueta="Seguro"
                valor={prestamo.seguro > 0 ? `${pesos(prestamo.seguro)} ${prestamo.seguro_modo}` : "Sin seguro"}
              />
              <Dato etiqueta="Cuotas" valor={`${prestamo.num_cuotas} ${FRECUENCIAS[prestamo.frecuencia].etiqueta.toLowerCase()}s`} />
              <Dato etiqueta="Entregado el" valor={fecha(prestamo.fecha_desembolso)} />
              <Dato etiqueta="Ganancia" valor={pesos(prestamo.interes + prestamo.seguro)} />
            </div>
            {prestamo.notas && <p className="whitespace-pre-line text-sm text-suave">{prestamo.notas}</p>}
          </div>

          <div className="tarjeta p-0">
            <h2 className="border-b border-borde px-4 py-3 font-semibold">Plan de cuotas</h2>
            <div className="max-h-[28rem] overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-superficie text-left text-xs uppercase text-suave">
                  <tr>
                    <th className="px-4 py-2">#</th>
                    <th className="py-2">Fecha</th>
                    <th className="py-2 text-right">Valor</th>
                    <th className="py-2 text-right">Pagado</th>
                    <th className="px-4 py-2 text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borde">
                  {listaCuotas.map((c) => {
                    const atrasada = c.fecha < hoy && c.estado !== "pagada";
                    return (
                      <tr key={c.id} className={c.fecha === hoy ? "bg-marca-50/60 dark:bg-marca-900/20" : ""}>
                        <td className="px-4 py-2 text-suave">{c.numero}</td>
                        <td className="py-2">{fecha(c.fecha)}</td>
                        <td className="py-2 text-right">{pesos(c.valor)}</td>
                        <td className="py-2 text-right">{c.pagado ? pesos(c.pagado) : "—"}</td>
                        <td className="px-4 py-2 text-right">
                          <span className={c.estado === "pagada" ? "text-marca-600" : atrasada ? "font-semibold text-red-600" : c.estado === "parcial" ? "text-amber-600" : "text-suave"}>
                            {c.estado === "pagada" ? "✓ Pagada" : atrasada ? "Atrasada" : c.estado === "parcial" ? "Parcial" : "Pendiente"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {prestamo.estado === "activo" && (
            <div className="tarjeta">
              <h2 className="mb-1 font-semibold">Registrar pago</h2>
              <p className="mb-3 text-sm text-suave">
                {porCobrarHoy > 0 ? `Debe hoy: ${pesos(porCobrarHoy)}` : siguiente ? `Próxima cuota ${fecha(siguiente.fecha)}: ${pesos(siguiente.valor - siguiente.pagado)}` : ""}
              </p>
              <Cobro
                prestamoId={id}
                sugerido={porCobrarHoy > 0 ? porCobrarHoy : siguiente ? siguiente.valor - siguiente.pagado : 0}
                saldo={saldo}
                clienteNombre={prestamo.cliente.nombre}
                telefono={prestamo.cliente.whatsapp ?? prestamo.cliente.telefono}
              />
            </div>
          )}

          <div className="tarjeta p-0">
            <h2 className="border-b border-borde px-4 py-3 font-semibold">Pagos ({listaPagos.filter((x) => !x.anulado).length})</h2>
            {listaPagos.length === 0 ? (
              <p className="px-4 py-3 text-sm text-suave">Sin pagos todavía</p>
            ) : (
              <ul className="max-h-96 divide-y divide-borde overflow-y-auto">
                {listaPagos.map((pg) => (
                  <li key={pg.id} className={"px-4 py-2.5 text-sm " + (pg.anulado ? "opacity-50" : "")}>
                    <div className="flex justify-between">
                      <span className={"font-semibold " + (pg.anulado ? "line-through" : "")}>{pesos(pg.monto)}</span>
                      <span className="text-suave">
                        {fecha(pg.fecha)} {horaCorta(pg.fecha_hora, empresa.zona_horaria)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 text-xs text-suave">
                      <span>
                        {pg.usuario_id ? nombreDe.get(pg.usuario_id) : ""}
                        {pg.nota ? ` · ${pg.nota}` : ""}
                        {pg.anulado ? ` · Anulado: ${pg.motivo_anulacion ?? ""}` : ""}
                      </span>
                      {esAdmin && !pg.anulado && <BotonAnularPago pagoId={pg.id} prestamoId={id} />}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {(noPagos?.length ?? 0) > 0 && (
            <div className="tarjeta p-0">
              <h2 className="border-b border-borde px-4 py-3 font-semibold">Visitas sin pago</h2>
              <ul className="divide-y divide-borde text-sm">
                {noPagos!.map((n) => (
                  <li key={n.id} className="flex justify-between px-4 py-2">
                    <span>{n.motivo}</span>
                    <span className="text-suave">{fecha(n.fecha)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Link href={`/clientes/${prestamo.cliente.id}`} className="btn-secundario w-full">
            Ver cliente
          </Link>
        </div>
      </div>
    </>
  );
}
