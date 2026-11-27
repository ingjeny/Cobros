"use client";

import { useState, useTransition } from "react";
import { registrarNoPago, registrarPago } from "@/lib/acciones/prestamos";
import { enlaceWhatsapp, pesos } from "@/lib/formato";

const MOTIVOS = ["No estaba", "No tenía plata", "Paga mañana", "Cerrado", "Otro"];

function nuevoUuid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (+c ^ (Math.random() * 16) >> (+c / 4)).toString(16),
  );
}

/** Formulario para registrar un pago o un "no pagó". Lo usan la lista del día y el detalle del préstamo. */
export function Cobro({
  prestamoId,
  sugerido,
  saldo,
  clienteNombre,
  telefono,
  onListo,
  compacto,
}: {
  prestamoId: string;
  sugerido: number;
  saldo: number;
  clienteNombre: string;
  telefono?: string | null;
  onListo?: () => void;
  compacto?: boolean;
}) {
  const [monto, setMonto] = useState(String(Math.min(sugerido, saldo) || ""));
  const [nota, setNota] = useState("");
  const [modo, setModo] = useState<"pago" | "nopago">("pago");
  const [motivo, setMotivo] = useState(MOTIVOS[0]);
  const [error, setError] = useState<string | null>(null);
  const [recibo, setRecibo] = useState<{ pagado: number; saldo: number } | null>(null);
  // Un identificador por intento: si se reenvía el mismo pago, la base de datos no lo duplica.
  const [uuid, setUuid] = useState(nuevoUuid);
  const [pendiente, startTransition] = useTransition();

  const valor = parseInt(monto.replace(/\D/g, ""), 10) || 0;

  function pagar() {
    setError(null);
    startTransition(async () => {
      const r = await registrarPago(prestamoId, valor, nota || null, uuid);
      if (r.error) {
        setError(r.error);
        return;
      }
      setRecibo({ pagado: valor, saldo: r.saldo ?? saldo - valor });
      setUuid(nuevoUuid());
      setNota("");
    });
  }

  function noPago() {
    setError(null);
    startTransition(async () => {
      const r = await registrarNoPago(prestamoId, motivo === "Otro" ? nota || "Otro" : motivo);
      if (r.error) setError(r.error);
      else onListo?.();
    });
  }

  if (recibo) {
    const mensaje = `Hola ${clienteNombre}, recibimos tu pago de ${pesos(recibo.pagado)}. Saldo pendiente: ${pesos(recibo.saldo)}. ¡Gracias!`;
    const wa = enlaceWhatsapp(telefono, mensaje);
    return (
      <div className="space-y-3 rounded-xl bg-marca-50 p-3 dark:bg-marca-900/30">
        <p className="font-semibold text-marca-700 dark:text-marca-100">
          ✓ Pago de {pesos(recibo.pagado)} registrado. Saldo: {pesos(recibo.saldo)}
        </p>
        <div className="flex flex-wrap gap-2">
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="btn-secundario flex-1">
              Enviar recibo por WhatsApp
            </a>
          )}
          <button type="button" className="btn-primario flex-1" onClick={() => (onListo ? onListo() : setRecibo(null))}>
            Listo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-fondo p-1 text-sm font-semibold">
        <button type="button" onClick={() => setModo("pago")} className={"rounded-lg py-2 " + (modo === "pago" ? "bg-superficie shadow-sm" : "text-suave")}>
          Pagó
        </button>
        <button type="button" onClick={() => setModo("nopago")} className={"rounded-lg py-2 " + (modo === "nopago" ? "bg-superficie shadow-sm" : "text-suave")}>
          No pagó
        </button>
      </div>

      {modo === "pago" ? (
        <>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-suave">$</span>
              <input
                className="campo pl-7 text-lg font-semibold"
                inputMode="numeric"
                value={monto ? Number(monto.replace(/\D/g, "")).toLocaleString("es-CO") : ""}
                onChange={(e) => setMonto(e.target.value.replace(/\D/g, ""))}
                aria-label="Valor del pago"
              />
            </div>
            <button type="button" className="btn-secundario px-3 text-sm" onClick={() => setMonto(String(saldo))}>
              Todo
            </button>
          </div>
          {!compacto && (
            <input className="campo" placeholder="Nota (opcional)" value={nota} onChange={(e) => setNota(e.target.value)} />
          )}
          <button type="button" className="btn-primario w-full text-lg" disabled={pendiente || valor <= 0} onClick={pagar}>
            {pendiente ? "Guardando…" : `Cobrar ${pesos(valor)}`}
          </button>
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {MOTIVOS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMotivo(m)}
                className={"rounded-full border px-3 py-1.5 text-sm " + (motivo === m ? "border-marca-600 bg-marca-50 text-marca-700 dark:bg-marca-900/40 dark:text-marca-100" : "border-borde")}
              >
                {m}
              </button>
            ))}
          </div>
          {motivo === "Otro" && (
            <input className="campo" placeholder="¿Qué pasó?" value={nota} onChange={(e) => setNota(e.target.value)} />
          )}
          <button type="button" className="btn-secundario w-full" disabled={pendiente} onClick={noPago}>
            {pendiente ? "Guardando…" : "Registrar que no pagó"}
          </button>
        </>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
