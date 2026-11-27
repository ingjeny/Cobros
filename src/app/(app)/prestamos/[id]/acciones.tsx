"use client";

import { useState, useTransition } from "react";
import { anularPago, anularPrestamo, aprobarPrestamo } from "@/lib/acciones/prestamos";

export function AccionesPrestamo({ prestamoId, estado, tienePagos }: { prestamoId: string; estado: string; tienePagos: boolean }) {
  const [pendiente, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  const ejecutar = (fn: () => Promise<{ error?: string; mensaje?: string }>) =>
    start(async () => {
      const r = await fn();
      setMsg(r.error ?? r.mensaje ?? null);
    });

  return (
    <div className="flex flex-wrap items-center gap-2">
      {estado === "pendiente" && (
        <button className="btn-primario" disabled={pendiente} onClick={() => ejecutar(() => aprobarPrestamo(prestamoId))}>
          Aprobar y entregar hoy
        </button>
      )}
      {(estado === "pendiente" || (estado === "activo" && !tienePagos)) && (
        <button
          className="btn-secundario text-red-600"
          disabled={pendiente}
          onClick={() => {
            const motivo = prompt("¿Por qué se anula el préstamo?");
            if (motivo !== null) ejecutar(() => anularPrestamo(prestamoId, motivo));
          }}
        >
          Anular préstamo
        </button>
      )}
      {msg && <span className="text-sm text-suave">{msg}</span>}
    </div>
  );
}

export function BotonAnularPago({ pagoId, prestamoId }: { pagoId: string; prestamoId: string }) {
  const [pendiente, start] = useTransition();
  return (
    <button
      className="text-xs text-red-600 hover:underline disabled:opacity-50"
      disabled={pendiente}
      onClick={() => {
        const motivo = prompt("¿Por qué se anula este pago?");
        if (motivo === null) return;
        start(async () => {
          const r = await anularPago(pagoId, prestamoId, motivo);
          if (r.error) alert(r.error);
        });
      }}
    >
      {pendiente ? "Anulando…" : "Anular"}
    </button>
  );
}
