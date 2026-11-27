"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Cobro } from "@/components/cobro";
import { Insignia } from "@/components/basicos";
import { pesos } from "@/lib/formato";
import type { ItemListaDia } from "@/lib/tipos";

type Filtro = "pendientes" | "todos" | "atrasados" | "listos";

export function ListaDia({ items, mostrarRuta }: { items: ItemListaDia[]; mostrarRuta: boolean }) {
  const [abierto, setAbierto] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("pendientes");

  const listo = (i: ItemListaDia) => i.pagado_hoy > 0 || i.no_pago_hoy !== null;

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return items.filter((i) => {
      if (q && !`${i.cliente_nombre} ${i.direccion ?? ""} ${i.negocio ?? ""}`.toLowerCase().includes(q)) return false;
      if (filtro === "pendientes") return !listo(i);
      if (filtro === "atrasados") return i.cuotas_atrasadas > 0;
      if (filtro === "listos") return listo(i);
      return true;
    });
  }, [items, busqueda, filtro]);

  const conteo = {
    pendientes: items.filter((i) => !listo(i)).length,
    atrasados: items.filter((i) => i.cuotas_atrasadas > 0).length,
    listos: items.filter(listo).length,
    todos: items.length,
  };

  return (
    <div className="space-y-3">
      <input className="campo" placeholder="Buscar cliente, dirección o negocio" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {(["pendientes", "atrasados", "listos", "todos"] as Filtro[]).map((f) => (
          <button
            key={f}
            onClick={() => setFiltro(f)}
            className={"shrink-0 rounded-full px-3 py-1.5 text-sm font-medium capitalize " + (filtro === f ? "bg-marca-600 text-white" : "bg-superficie text-suave border border-borde")}
          >
            {f} ({conteo[f]})
          </button>
        ))}
      </div>

      {visibles.length === 0 && <div className="tarjeta py-8 text-center text-suave">No hay clientes en esta lista</div>}

      <ul className="grid gap-3 md:grid-cols-2">
        {visibles.map((i) => {
          const porCobrar = i.cuota_hoy + i.atrasado;
          const estaAbierto = abierto === i.prestamo_id;
          return (
            <li key={i.prestamo_id} className={"tarjeta " + (estaAbierto ? "md:col-span-2" : "")}>
              <button className="flex w-full items-start justify-between gap-3 text-left" onClick={() => setAbierto(estaAbierto ? null : i.prestamo_id)}>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{i.cliente_nombre}</p>
                  <p className="truncate text-sm text-suave">
                    {[i.direccion, i.negocio].filter(Boolean).join(" · ") || "Sin dirección"}
                    {mostrarRuta && ` · ${i.ruta_nombre}`}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {i.pagado_hoy > 0 && <Insignia color="verde">Pagó {pesos(i.pagado_hoy)}</Insignia>}
                    {i.no_pago_hoy && <Insignia color="ambar">No pagó: {i.no_pago_hoy}</Insignia>}
                    {i.cuotas_atrasadas > 0 && (
                      <Insignia color="rojo">
                        {i.cuotas_atrasadas} atrasada{i.cuotas_atrasadas > 1 ? "s" : ""} · {i.dias_atraso} día{i.dias_atraso > 1 ? "s" : ""}
                      </Insignia>
                    )}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-lg font-bold">{pesos(porCobrar)}</p>
                  <p className="text-xs text-suave">saldo {pesos(i.saldo)}</p>
                </div>
              </button>

              {estaAbierto && (
                <div className="mt-4 border-t border-borde pt-4">
                  {i.saldo > 0 ? (
                    <Cobro
                      prestamoId={i.prestamo_id}
                      sugerido={porCobrar > 0 ? porCobrar : (i.valor_cuota ?? 0)}
                      saldo={i.saldo}
                      clienteNombre={i.cliente_nombre}
                      telefono={i.telefono}
                      onListo={() => setAbierto(null)}
                      compacto
                    />
                  ) : (
                    <p className="text-sm text-marca-600">Préstamo pagado por completo 🎉</p>
                  )}
                  <div className="mt-3 flex gap-4 text-sm">
                    <Link href={`/prestamos/${i.prestamo_id}`} className="text-marca-600 hover:underline">
                      Ver préstamo
                    </Link>
                    <Link href={`/clientes/${i.cliente_id}`} className="text-marca-600 hover:underline">
                      Ver cliente
                    </Link>
                    {i.telefono && (
                      <a href={`tel:${i.telefono}`} className="text-marca-600 hover:underline">
                        Llamar
                      </a>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
