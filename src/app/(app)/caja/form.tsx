"use client";

import { useActionState, useState, useTransition } from "react";
import { agregarGasto, borrarGasto, cerrarCaja, cuadrarCaja, fijarBase } from "@/lib/acciones/caja";
import { BotonEnviar, Mensaje } from "@/components/ui";
import { pesos } from "@/lib/formato";

function InputPesos({ name, defaultValue, placeholder }: { name: string; defaultValue?: number; placeholder?: string }) {
  const [v, setV] = useState(defaultValue ? String(defaultValue) : "");
  return (
    <div className="relative flex-1">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-suave">$</span>
      <input
        name={name}
        className="campo pl-7"
        inputMode="numeric"
        placeholder={placeholder}
        value={v ? Number(v).toLocaleString("es-CO") : ""}
        onChange={(e) => setV(e.target.value.replace(/\D/g, ""))}
      />
    </div>
  );
}

export function FormBase({ base }: { base: number }) {
  const [estado, accion] = useActionState(fijarBase, null);
  return (
    <form action={accion} className="space-y-2">
      <label className="etiqueta">Base del día</label>
      <div className="flex gap-2">
        <InputPesos name="base" defaultValue={base} placeholder="0" />
        <BotonEnviar className="btn-secundario">Guardar</BotonEnviar>
      </div>
      <Mensaje estado={estado} />
    </form>
  );
}

export function FormCerrar({ esperado }: { esperado: number }) {
  const [estado, accion] = useActionState(cerrarCaja, null);
  return (
    <form
      action={accion}
      className="space-y-2"
      onSubmit={(e) => {
        if (!confirm("¿Cerrar la caja de hoy? Después solo el admin la puede reabrir.")) e.preventDefault();
      }}
    >
      <label className="etiqueta">Efectivo que entrego (debería ser {pesos(esperado)})</label>
      <InputPesos name="entregado" defaultValue={Math.max(0, esperado)} />
      <input name="nota" className="campo" placeholder="Nota (opcional)" />
      <Mensaje estado={estado} />
      <BotonEnviar className="btn-primario w-full">Cerrar caja</BotonEnviar>
    </form>
  );
}

const CATEGORIAS = ["gasolina", "comida", "transporte", "papelería", "otro"];

export function FormGasto() {
  const [estado, accion] = useActionState(agregarGasto, null);
  return (
    <form action={accion} className="space-y-2" key={estado?.marca ?? 0}>
      <div className="flex gap-2">
        <select name="categoria" className="campo w-36 capitalize">
          {CATEGORIAS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <InputPesos name="monto" placeholder="Valor" />
      </div>
      <div className="flex gap-2">
        <input name="nota" className="campo" placeholder="Detalle (opcional)" />
        <BotonEnviar className="btn-secundario">Agregar</BotonEnviar>
      </div>
      <Mensaje estado={estado?.error ? estado : null} />
    </form>
  );
}

export function BotonBorrarGasto({ id }: { id: string }) {
  const [pendiente, start] = useTransition();
  return (
    <button className="text-xs text-red-600 hover:underline disabled:opacity-50" disabled={pendiente} onClick={() => start(() => borrarGasto(id))}>
      Quitar
    </button>
  );
}

export function BotonesCuadre({ cajaId, estado }: { cajaId: string; estado: string }) {
  const [pendiente, start] = useTransition();
  return (
    <div className="flex gap-2 text-xs">
      {estado === "cerrada" && (
        <button className="font-semibold text-marca-600 hover:underline" disabled={pendiente} onClick={() => start(async () => void (await cuadrarCaja(cajaId, false)))}>
          Cuadrar
        </button>
      )}
      <button
        className="text-suave hover:underline"
        disabled={pendiente}
        onClick={() => {
          if (confirm("¿Reabrir esta caja?")) start(async () => void (await cuadrarCaja(cajaId, true)));
        }}
      >
        Reabrir
      </button>
    </div>
  );
}
