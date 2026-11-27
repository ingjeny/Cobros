"use client";

import { useActionState, useState, useTransition } from "react";
import { cambiarClave, cambiarEstadoUsuario, crearUsuario } from "@/lib/acciones/admin";
import { BotonEnviar, Campo, Mensaje } from "@/components/ui";

export function FormUsuario() {
  const [estado, accion] = useActionState(crearUsuario, null);
  return (
    <form action={accion} className="space-y-3" key={estado?.marca ?? 0}>
      <Campo etiqueta="Nombre">
        <input name="nombre" className="campo" required />
      </Campo>
      <Campo etiqueta="Teléfono">
        <input name="telefono" className="campo" inputMode="tel" />
      </Campo>
      <Campo etiqueta="Usuario para entrar" ayuda="Sin espacios. Ej: juan">
        <input name="usuario" className="campo" autoCapitalize="none" autoComplete="off" required />
      </Campo>
      <Campo etiqueta="Contraseña" ayuda="Mínimo 8 caracteres. Entrégasela al cobrador.">
        <input name="clave" type="text" className="campo" autoComplete="new-password" minLength={8} required />
      </Campo>
      <Campo etiqueta="Rol">
        <select name="rol" className="campo" defaultValue="cobrador">
          <option value="cobrador">Cobrador (solo sus rutas)</option>
          <option value="admin">Administrador (todo)</option>
        </select>
      </Campo>
      <Mensaje estado={estado} />
      <BotonEnviar className="btn-primario w-full">Crear usuario</BotonEnviar>
    </form>
  );
}

export function AccionesUsuario({ id, activo }: { id: string; activo: boolean }) {
  const [pendiente, start] = useTransition();
  const [verClave, setVerClave] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [estado, accion] = useActionState(cambiarClave, null);

  return (
    <div className="mt-3 space-y-2 border-t border-borde pt-3">
      <div className="flex flex-wrap gap-2">
        <button
          className="btn-secundario min-h-9 py-1.5 text-sm"
          disabled={pendiente}
          onClick={() =>
            start(async () => {
              const r = await cambiarEstadoUsuario(id, !activo);
              setMsg(r.error ?? r.mensaje ?? null);
            })
          }
        >
          {activo ? "Desactivar" : "Activar"}
        </button>
        <button className="btn-secundario min-h-9 py-1.5 text-sm" onClick={() => setVerClave(!verClave)}>
          Cambiar contraseña
        </button>
        {msg && <span className="self-center text-sm text-suave">{msg}</span>}
      </div>
      {verClave && (
        <form action={accion} className="flex flex-col gap-2 sm:flex-row">
          <input type="hidden" name="id" value={id} />
          <input name="clave" className="campo" placeholder="Nueva contraseña" minLength={8} required />
          <BotonEnviar className="btn-primario">Guardar</BotonEnviar>
        </form>
      )}
      <Mensaje estado={estado} />
    </div>
  );
}
