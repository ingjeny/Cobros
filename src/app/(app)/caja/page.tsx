import { requireSesion } from "@/lib/sesion";
import { fecha, fechaLarga, pesos } from "@/lib/formato";
import { Encabezado, Insignia } from "@/components/basicos";
import { BotonesCuadre, FormBase, FormCerrar, FormGasto, BotonBorrarGasto } from "./form";
import type { ResumenCaja } from "@/lib/tipos";

export const metadata = { title: "Caja" };

function Linea({ t, v, signo, fuerte }: { t: string; v: number; signo?: "+" | "−"; fuerte?: boolean }) {
  return (
    <div className={"flex justify-between py-1.5 " + (fuerte ? "text-lg font-bold" : "")}>
      <span className={fuerte ? "" : "text-suave"}>{t}</span>
      <span>
        {signo && <span className="mr-1 text-suave">{signo}</span>}
        {pesos(v)}
      </span>
    </div>
  );
}

const ESTADO_COLOR = { abierta: "ambar", cerrada: "gris", cuadrada: "verde" } as const;

export default async function CajaPage({ searchParams }: { searchParams: Promise<{ fecha?: string }> }) {
  const { supabase, usuario, esAdmin, hoy } = await requireSesion();
  const { fecha: fechaParam } = await searchParams;
  const dia = esAdmin && fechaParam && /^\d{4}-\d{2}-\d{2}$/.test(fechaParam) ? fechaParam : hoy;

  const [{ data: mio }, { data: gastos }] = await Promise.all([
    supabase.rpc("resumen_caja", { p_usuario: usuario.id, p_fecha: hoy }).single(),
    supabase.from("gastos").select("*").eq("usuario_id", usuario.id).eq("fecha", hoy).order("created_at"),
  ]);
  const caja = mio as ResumenCaja | null;

  // Admin: cajas de todos los usuarios activos
  let equipo: { id: string; nombre: string; caja_id: string | null; r: ResumenCaja | null }[] = [];
  if (esAdmin) {
    const [{ data: usuarios }, { data: cajas }] = await Promise.all([
      supabase.from("usuarios").select("id, nombre").eq("activo", true).order("nombre"),
      supabase.from("cajas").select("id, usuario_id").eq("fecha", dia),
    ]);
    equipo = await Promise.all(
      (usuarios ?? []).map(async (u) => {
        const { data } = await supabase.rpc("resumen_caja", { p_usuario: u.id, p_fecha: dia }).single();
        return {
          id: u.id as string,
          nombre: u.nombre as string,
          caja_id: (cajas ?? []).find((c) => c.usuario_id === u.id)?.id ?? null,
          r: data as ResumenCaja | null,
        };
      }),
    );
  }

  return (
    <>
      <Encabezado titulo="Caja del día" subtitulo={fechaLarga(hoy)} />

      <div className="grid gap-4 lg:grid-cols-2">
        {caja && (
          <div className="tarjeta">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-semibold">Mi caja</h2>
              <Insignia color={ESTADO_COLOR[caja.estado]}>{caja.estado}</Insignia>
            </div>
            <Linea t="Base (con lo que salí)" v={caja.base} />
            <Linea t="Cobrado" v={caja.cobrado} signo="+" />
            <Linea t="Prestado" v={caja.prestado} signo="−" />
            <Linea t="Gastos" v={caja.gastos} signo="−" />
            <div className="my-1 border-t border-borde" />
            <Linea t="Debo entregar" v={caja.esperado} fuerte />
            {caja.estado !== "abierta" && (
              <>
                <Linea t="Entregué" v={caja.entregado ?? 0} />
                <Linea t="Diferencia" v={caja.diferencia ?? 0} />
              </>
            )}
            {caja.estado === "abierta" && (
              <div className="mt-4 space-y-4 border-t border-borde pt-4">
                <FormBase base={caja.base} />
                <FormCerrar esperado={caja.esperado} />
              </div>
            )}
          </div>
        )}

        <div className="tarjeta">
          <h2 className="mb-3 font-semibold">Mis gastos de hoy</h2>
          {caja?.estado === "abierta" && <FormGasto />}
          <ul className="mt-3 divide-y divide-borde text-sm">
            {(gastos ?? []).map((g) => (
              <li key={g.id} className="flex items-center justify-between py-2">
                <span>
                  <span className="capitalize">{g.categoria}</span>
                  {g.nota && <span className="text-suave"> · {g.nota}</span>}
                </span>
                <span className="flex items-center gap-3">
                  {pesos(g.monto)}
                  {caja?.estado === "abierta" && <BotonBorrarGasto id={g.id} />}
                </span>
              </li>
            ))}
            {!gastos?.length && <li className="py-2 text-suave">Sin gastos</li>}
          </ul>
        </div>
      </div>

      {esAdmin && (
        <section className="mt-8">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">Cajas del equipo</h2>
              <p className="text-sm text-suave">{fecha(dia)}</p>
            </div>
            <form className="flex gap-2">
              <input type="date" name="fecha" defaultValue={dia} className="campo" />
              <button className="btn-secundario">Ver</button>
            </form>
          </div>
          <div className="tarjeta overflow-x-auto p-0">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-xs uppercase text-suave">
                <tr className="border-b border-borde">
                  <th className="px-4 py-2">Persona</th>
                  <th className="py-2 text-right">Base</th>
                  <th className="py-2 text-right">Cobrado</th>
                  <th className="py-2 text-right">Prestado</th>
                  <th className="py-2 text-right">Gastos</th>
                  <th className="py-2 text-right">A entregar</th>
                  <th className="py-2 text-right">Entregó</th>
                  <th className="px-4 py-2 text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borde">
                {equipo.map(({ id, nombre, caja_id, r }) =>
                  r ? (
                    <tr key={id}>
                      <td className="px-4 py-2 font-medium">{nombre}</td>
                      <td className="py-2 text-right">{pesos(r.base)}</td>
                      <td className="py-2 text-right">{pesos(r.cobrado)}</td>
                      <td className="py-2 text-right">{pesos(r.prestado)}</td>
                      <td className="py-2 text-right">{pesos(r.gastos)}</td>
                      <td className="py-2 text-right font-semibold">{pesos(r.esperado)}</td>
                      <td className="py-2 text-right">
                        {r.entregado !== null ? pesos(r.entregado) : "—"}
                        {r.diferencia ? <span className={"block text-xs " + (r.diferencia < 0 ? "text-red-600" : "text-marca-600")}>{r.diferencia > 0 ? "+" : ""}{pesos(r.diferencia)}</span> : null}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <div className="flex flex-col items-end gap-1">
                          <Insignia color={ESTADO_COLOR[r.estado]}>{r.estado}</Insignia>
                          {caja_id && r.estado !== "abierta" && <BotonesCuadre cajaId={caja_id} estado={r.estado} />}
                        </div>
                      </td>
                    </tr>
                  ) : null,
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
