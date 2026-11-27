"use client";

import { useActionState, useTransition } from "react";
import { agregarFestivo, guardarConfiguracion, quitarFestivo } from "@/lib/acciones/admin";
import { FRECUENCIAS } from "@/lib/calculo";
import { BotonEnviar, Campo, Mensaje } from "@/components/ui";
import type { Empresa } from "@/lib/tipos";

export function FormConfiguracion({ empresa }: { empresa: Empresa }) {
  const [estado, accion] = useActionState(guardarConfiguracion, null);
  return (
    <form action={accion} className="tarjeta space-y-4">
      <Campo etiqueta="Nombre del negocio">
        <input name="nombre" defaultValue={empresa.nombre} className="campo" required />
      </Campo>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Interés por defecto (%)">
          <input name="porcentaje_defecto" defaultValue={Number(empresa.porcentaje_defecto)} className="campo" inputMode="decimal" />
        </Campo>
        <Campo etiqueta="Tipo de interés">
          <select name="tipo_interes_defecto" defaultValue={empresa.tipo_interes_defecto} className="campo">
            <option value="total">Sobre el total</option>
            <option value="periodo">Mensual</option>
          </select>
        </Campo>
        <Campo etiqueta="Número de cuotas">
          <input name="cuotas_defecto" defaultValue={empresa.cuotas_defecto} className="campo" inputMode="numeric" />
        </Campo>
        <Campo etiqueta="Frecuencia">
          <select name="frecuencia_defecto" defaultValue={empresa.frecuencia_defecto} className="campo">
            {Object.entries(FRECUENCIAS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.etiqueta}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Seguro">
          <select name="seguro_tipo_defecto" defaultValue={empresa.seguro_tipo_defecto} className="campo">
            <option value="ninguno">Sin seguro</option>
            <option value="porcentaje">Porcentaje</option>
            <option value="fijo">Valor fijo</option>
          </select>
        </Campo>
        <Campo etiqueta="Valor del seguro" ayuda="% o pesos, según el tipo">
          <input name="seguro_valor_defecto" defaultValue={Number(empresa.seguro_valor_defecto)} className="campo" inputMode="decimal" />
        </Campo>
        <Campo etiqueta="El seguro…" className="sm:col-span-2">
          <select name="seguro_modo_defecto" defaultValue={empresa.seguro_modo_defecto} className="campo">
            <option value="descontado">Se descuenta del dinero entregado</option>
            <option value="sumado">Se suma al total a pagar</option>
          </select>
        </Campo>
        <Campo etiqueta="Redondear cuotas a" ayuda="100 = a la centena, 1000 = al mil">
          <select name="redondeo" defaultValue={empresa.redondeo} className="campo">
            <option value="1">Sin redondeo</option>
            <option value="50">50</option>
            <option value="100">100</option>
            <option value="500">500</option>
            <option value="1000">1.000</option>
          </select>
        </Campo>
      </div>
      <label className="flex items-center gap-3">
        <input type="checkbox" name="saltar_domingos" defaultChecked={empresa.saltar_domingos} className="size-5 accent-marca-600" />
        No cobrar los domingos
      </label>
      <label className="flex items-center gap-3">
        <input type="checkbox" name="prestamos_requieren_aprobacion" defaultChecked={empresa.prestamos_requieren_aprobacion} className="size-5 accent-marca-600" />
        Los préstamos que crean los cobradores necesitan mi aprobación
      </label>
      <Mensaje estado={estado} />
      <BotonEnviar className="btn-primario w-full sm:w-auto">Guardar configuración</BotonEnviar>
    </form>
  );
}

export function FormFestivo() {
  const [estado, accion] = useActionState(agregarFestivo, null);
  return (
    <form action={accion} className="space-y-2">
      <div className="flex gap-2">
        <input name="fecha" type="date" className="campo" required />
        <BotonEnviar className="btn-secundario">Agregar</BotonEnviar>
      </div>
      <input name="descripcion" className="campo" placeholder="Descripción (opcional)" />
      <Mensaje estado={estado} />
    </form>
  );
}

export function BotonQuitarFestivo({ fecha }: { fecha: string }) {
  const [pendiente, start] = useTransition();
  return (
    <button className="text-red-600 hover:underline disabled:opacity-50" disabled={pendiente} onClick={() => start(() => quitarFestivo(fecha))}>
      Quitar
    </button>
  );
}
