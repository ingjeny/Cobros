"use client";

import { useActionState } from "react";
import { guardarRuta } from "@/lib/acciones/admin";
import { BotonEnviar, Campo, Mensaje } from "@/components/ui";
import type { Ruta } from "@/lib/tipos";

export function FormRuta({ ruta, personas }: { ruta?: Ruta; personas: { id: string; nombre: string }[] }) {
  const [estado, accion] = useActionState(guardarRuta, null);
  return (
    <form action={accion} className="space-y-3">
      {ruta && <input type="hidden" name="id" value={ruta.id} />}
      <Campo etiqueta="Nombre">
        <input name="nombre" defaultValue={ruta?.nombre} className="campo" placeholder="Ej: Ruta Centro" required />
      </Campo>
      <Campo etiqueta="¿Quién cobra?">
        <select name="cobrador_id" defaultValue={ruta?.cobrador_id ?? ""} className="campo">
          <option value="">Sin asignar</option>
          {personas.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
      </Campo>
      {ruta && (
        <Campo etiqueta="Estado">
          <select name="activa" defaultValue={ruta.activa ? "on" : "off"} className="campo">
            <option value="on">Activa</option>
            <option value="off">Inactiva</option>
          </select>
        </Campo>
      )}
      <Mensaje estado={estado} />
      <BotonEnviar className={ruta ? "btn-secundario w-full" : "btn-primario w-full"}>{ruta ? "Guardar" : "Crear ruta"}</BotonEnviar>
    </form>
  );
}
