"use client";

import { useActionState } from "react";
import { guardarCliente } from "@/lib/acciones/clientes";
import { BotonEnviar, Campo, Mensaje } from "@/components/ui";
import type { Cliente } from "@/lib/tipos";

export function FormCliente({ cliente, rutas }: { cliente?: Cliente; rutas: { id: string; nombre: string }[] }) {
  const [estado, accion] = useActionState(guardarCliente, null);
  return (
    <form action={accion} className="space-y-4">
      {cliente && <input type="hidden" name="id" value={cliente.id} />}
      <div className="tarjeta grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombre completo *" className="sm:col-span-2">
          <input name="nombre" defaultValue={cliente?.nombre} className="campo" required autoComplete="off" />
        </Campo>
        <Campo etiqueta="Cédula / documento">
          <input name="documento" defaultValue={cliente?.documento ?? ""} className="campo" inputMode="numeric" />
        </Campo>
        <Campo etiqueta="Ruta *">
          <select name="ruta_id" defaultValue={cliente?.ruta_id ?? rutas[0]?.id} className="campo" required>
            {rutas.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Teléfono">
          <input name="telefono" defaultValue={cliente?.telefono ?? ""} className="campo" inputMode="tel" />
        </Campo>
        <Campo etiqueta="WhatsApp" ayuda="Si es distinto al teléfono">
          <input name="whatsapp" defaultValue={cliente?.whatsapp ?? ""} className="campo" inputMode="tel" />
        </Campo>
        <Campo etiqueta="Dirección" className="sm:col-span-2">
          <input name="direccion" defaultValue={cliente?.direccion ?? ""} className="campo" />
        </Campo>
        <Campo etiqueta="Negocio">
          <input name="negocio" defaultValue={cliente?.negocio ?? ""} className="campo" placeholder="Ej: Tienda La Esquina" />
        </Campo>
        <Campo etiqueta="Orden de visita" ayuda="Número para ordenar la ruta">
          <input name="orden_visita" type="number" defaultValue={cliente?.orden_visita ?? 0} className="campo" inputMode="numeric" />
        </Campo>
        <Campo etiqueta="Referencias" className="sm:col-span-2">
          <textarea name="referencias" defaultValue={cliente?.referencias ?? ""} className="campo" rows={2} placeholder="Nombre y teléfono de referencias" />
        </Campo>
        {cliente && (
          <Campo etiqueta="Calificación">
            <select name="calificacion" defaultValue={cliente.calificacion} className="campo">
              <option value="nuevo">Nuevo</option>
              <option value="bueno">Buen pagador</option>
              <option value="regular">Regular</option>
              <option value="moroso">Moroso</option>
            </select>
          </Campo>
        )}
        <Campo etiqueta="Notas" className="sm:col-span-2">
          <textarea name="notas" defaultValue={cliente?.notas ?? ""} className="campo" rows={2} />
        </Campo>
      </div>
      <Mensaje estado={estado} />
      <div className="flex flex-col gap-2 sm:flex-row">
        {!cliente && (
          <BotonEnviar name="y_prestamo" value="1" className="btn-primario flex-1">
            Guardar y crear préstamo
          </BotonEnviar>
        )}
        <BotonEnviar className={cliente ? "btn-primario flex-1" : "btn-secundario flex-1"}>
          {cliente ? "Guardar cambios" : "Solo guardar"}
        </BotonEnviar>
      </div>
    </form>
  );
}
