"use client";

import { useActionState, useMemo, useState } from "react";
import { crearPrestamo } from "@/lib/acciones/prestamos";
import { calcularPrestamo, FRECUENCIAS, type Frecuencia, type SeguroModo, type SeguroTipo, type TipoInteres } from "@/lib/calculo";
import { fecha, pesos } from "@/lib/formato";
import { BotonEnviar, Campo, Mensaje } from "@/components/ui";
import type { Empresa } from "@/lib/tipos";

function aNumero(v: string) {
  const n = parseFloat(v.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

export function FormPrestamo({
  clienteId,
  empresa,
  hoy,
  festivos,
  esAdmin,
  requiereAprobacion,
}: {
  clienteId: string;
  empresa: Empresa;
  hoy: string;
  festivos: string[];
  esAdmin: boolean;
  requiereAprobacion: boolean;
}) {
  const [estado, accion] = useActionState(crearPrestamo, null);
  const [monto, setMonto] = useState("");
  const [tipoInteres, setTipoInteres] = useState<TipoInteres>(empresa.tipo_interes_defecto);
  const [porcentaje, setPorcentaje] = useState(String(empresa.porcentaje_defecto));
  const [seguroTipo, setSeguroTipo] = useState<SeguroTipo>(empresa.seguro_tipo_defecto);
  const [seguroValor, setSeguroValor] = useState(String(empresa.seguro_valor_defecto));
  const [seguroModo, setSeguroModo] = useState<SeguroModo>(empresa.seguro_modo_defecto);
  const [numCuotas, setNumCuotas] = useState(String(empresa.cuotas_defecto));
  const [frecuencia, setFrecuencia] = useState<Frecuencia>(empresa.frecuencia_defecto);
  const [fechaInicio, setFechaInicio] = useState(hoy);
  const [saltarDomingos, setSaltarDomingos] = useState(empresa.saltar_domingos);
  const [verCuotas, setVerCuotas] = useState(false);

  const montoNum = parseInt(monto.replace(/\D/g, ""), 10) || 0;

  const calculo = useMemo(() => {
    try {
      return {
        r: calcularPrestamo({
          monto: montoNum,
          tipoInteres,
          porcentaje: aNumero(porcentaje),
          seguroTipo,
          seguroValor: seguroTipo === "ninguno" ? 0 : aNumero(seguroValor),
          seguroModo,
          numCuotas: parseInt(numCuotas, 10) || 0,
          frecuencia,
          fechaInicio,
          saltarDomingos,
          festivos,
          redondeo: empresa.redondeo,
        }),
      };
    } catch (e) {
      return { error: (e as Error).message };
    }
  }, [montoNum, tipoInteres, porcentaje, seguroTipo, seguroValor, seguroModo, numCuotas, frecuencia, fechaInicio, saltarDomingos, festivos, empresa.redondeo]);

  const r = calculo.r;
  const ultimaDistinta = r && r.cuotas.length > 1 && r.cuotas[r.cuotas.length - 1].valor !== r.valorCuota;

  return (
    <form action={accion} className="grid gap-4 lg:grid-cols-5">
      <input type="hidden" name="cliente_id" value={clienteId} />

      <div className="tarjeta space-y-4 lg:col-span-3">
        <Campo etiqueta="Monto a prestar">
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-suave">$</span>
            <input
              name="monto"
              className="campo pl-7 text-xl font-bold"
              inputMode="numeric"
              value={montoNum ? montoNum.toLocaleString("es-CO") : ""}
              onChange={(e) => setMonto(e.target.value.replace(/\D/g, ""))}
              placeholder="100.000"
              required
              autoFocus
            />
          </div>
        </Campo>

        <div className="grid grid-cols-2 gap-3">
          <Campo etiqueta={tipoInteres === "total" ? "Interés (%) total" : "Interés (%) mensual"}>
            <input name="porcentaje" className="campo" inputMode="decimal" value={porcentaje} onChange={(e) => setPorcentaje(e.target.value)} />
          </Campo>
          <Campo etiqueta="Tipo de interés">
            <select name="tipo_interes" className="campo" value={tipoInteres} onChange={(e) => setTipoInteres(e.target.value as TipoInteres)}>
              <option value="total">Sobre el total</option>
              <option value="periodo">Mensual</option>
            </select>
          </Campo>
          <Campo etiqueta="Número de cuotas">
            <input name="num_cuotas" className="campo" inputMode="numeric" value={numCuotas} onChange={(e) => setNumCuotas(e.target.value.replace(/\D/g, ""))} />
          </Campo>
          <Campo etiqueta="Frecuencia">
            <select name="frecuencia" className="campo" value={frecuencia} onChange={(e) => setFrecuencia(e.target.value as Frecuencia)}>
              {Object.entries(FRECUENCIAS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.etiqueta}
                </option>
              ))}
            </select>
          </Campo>
        </div>

        <fieldset className="rounded-xl border border-borde p-3">
          <legend className="px-1 text-sm font-medium text-suave">Seguro</legend>
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Tipo">
              <select name="seguro_tipo" className="campo" value={seguroTipo} onChange={(e) => setSeguroTipo(e.target.value as SeguroTipo)}>
                <option value="ninguno">Sin seguro</option>
                <option value="porcentaje">Porcentaje</option>
                <option value="fijo">Valor fijo</option>
              </select>
            </Campo>
            {seguroTipo !== "ninguno" && (
              <Campo etiqueta={seguroTipo === "fijo" ? "Valor ($)" : "Porcentaje (%)"}>
                <input name="seguro_valor" className="campo" inputMode="decimal" value={seguroValor} onChange={(e) => setSeguroValor(e.target.value)} />
              </Campo>
            )}
            {seguroTipo !== "ninguno" && (
              <Campo etiqueta="¿Cómo se cobra?" className="col-span-2">
                <select name="seguro_modo" className="campo" value={seguroModo} onChange={(e) => setSeguroModo(e.target.value as SeguroModo)}>
                  <option value="descontado">Se descuenta del dinero entregado</option>
                  <option value="sumado">Se suma al total a pagar</option>
                </select>
              </Campo>
            )}
            {seguroTipo === "ninguno" && <input type="hidden" name="seguro_modo" value={seguroModo} />}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <Campo etiqueta="Fecha de entrega" ayuda={esAdmin ? undefined : "Solo el admin puede cambiarla"}>
            <input name="fecha_inicio" type="date" className="campo" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} disabled={!esAdmin} />
          </Campo>
          <label className="flex items-center gap-2 self-end pb-3">
            <input type="checkbox" name="saltar_domingos" checked={saltarDomingos} onChange={(e) => setSaltarDomingos(e.target.checked)} className="size-5 accent-marca-600" />
            <span>No cobrar domingos</span>
          </label>
        </div>

        <Campo etiqueta="Notas">
          <textarea name="notas" className="campo" rows={2} />
        </Campo>
      </div>

      <div className="space-y-4 lg:col-span-2">
        <div className="tarjeta space-y-3 lg:sticky lg:top-8">
          <h2 className="font-semibold">Resumen</h2>
          {!r ? (
            <p className="text-sm text-suave">{montoNum ? calculo.error : "Escribe el monto para ver el cálculo"}</p>
          ) : (
            <>
              <dl className="space-y-1.5 text-sm">
                <Fila t="Monto" v={pesos(montoNum)} />
                <Fila t="Interés" v={pesos(r.interes)} />
                {r.seguro > 0 && <Fila t={`Seguro (${seguroModo})`} v={pesos(r.seguro)} />}
                <div className="my-2 border-t border-borde" />
                <Fila t="Se le entrega" v={pesos(r.entregado)} fuerte />
                <Fila t="Total a pagar" v={pesos(r.totalPagar)} fuerte />
              </dl>
              <div className="rounded-xl bg-marca-50 p-3 text-center dark:bg-marca-900/30">
                <p className="text-sm text-suave">
                  {r.cuotas.length} cuotas {FRECUENCIAS[frecuencia].etiqueta.toLowerCase()}s de
                </p>
                <p className="text-3xl font-bold text-marca-700 dark:text-marca-100">{pesos(r.valorCuota)}</p>
                {ultimaDistinta && <p className="text-xs text-suave">última cuota: {pesos(r.cuotas[r.cuotas.length - 1].valor)}</p>}
                <p className="mt-1 text-xs text-suave">
                  del {fecha(r.cuotas[0].fecha)} al {fecha(r.fechaFin)}
                </p>
              </div>
              <button type="button" className="text-sm text-marca-600 hover:underline" onClick={() => setVerCuotas(!verCuotas)}>
                {verCuotas ? "Ocultar" : "Ver"} plan de cuotas
              </button>
              {verCuotas && (
                <ol className="max-h-64 space-y-1 overflow-y-auto text-sm">
                  {r.cuotas.map((c) => (
                    <li key={c.numero} className="flex justify-between border-b border-borde py-1">
                      <span className="text-suave">
                        #{c.numero} · {fecha(c.fecha)}
                      </span>
                      <span>{pesos(c.valor)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </>
          )}
          {requiereAprobacion && <p className="rounded-xl bg-amber-50 p-2 text-sm text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">Este préstamo quedará pendiente hasta que el admin lo apruebe.</p>}
          <Mensaje estado={estado} />
          <BotonEnviar className="btn-primario w-full text-lg" disabled={!r} pendiente="Creando…">
            Crear préstamo
          </BotonEnviar>
        </div>
      </div>
    </form>
  );
}

function Fila({ t, v, fuerte }: { t: string; v: string; fuerte?: boolean }) {
  return (
    <div className={"flex justify-between " + (fuerte ? "font-semibold" : "")}>
      <dt className={fuerte ? "" : "text-suave"}>{t}</dt>
      <dd>{v}</dd>
    </div>
  );
}
