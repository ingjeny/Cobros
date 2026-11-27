"use client";

import { useActionState } from "react";
import { iniciarSesion, registrarEmpresa } from "@/lib/acciones/auth";
import { BotonEnviar, Campo, Mensaje } from "@/components/ui";

export function FormLogin() {
  const [estado, accion] = useActionState(iniciarSesion, null);
  return (
    <form action={accion} className="space-y-4">
      <Campo etiqueta="Usuario">
        <input name="usuario" className="campo" autoComplete="username" autoCapitalize="none" required />
      </Campo>
      <Campo etiqueta="Contraseña">
        <input name="clave" type="password" className="campo" autoComplete="current-password" required />
      </Campo>
      <Mensaje estado={estado} />
      <BotonEnviar className="btn-primario w-full" pendiente="Entrando…">
        Entrar
      </BotonEnviar>
    </form>
  );
}

export function FormRegistro() {
  const [estado, accion] = useActionState(registrarEmpresa, null);
  return (
    <form action={accion} className="space-y-4">
      <Campo etiqueta="Nombre del negocio">
        <input name="empresa" className="campo" required />
      </Campo>
      <Campo etiqueta="Tu nombre">
        <input name="nombre" className="campo" autoComplete="name" required />
      </Campo>
      <Campo etiqueta="Teléfono">
        <input name="telefono" className="campo" inputMode="tel" autoComplete="tel" />
      </Campo>
      <Campo etiqueta="Usuario para entrar" ayuda="Sin espacios. Ej: carlos o carlos.perez">
        <input name="usuario" className="campo" autoComplete="username" autoCapitalize="none" required />
      </Campo>
      <Campo etiqueta="Contraseña" ayuda="Mínimo 8 caracteres">
        <input name="clave" type="password" className="campo" autoComplete="new-password" minLength={8} required />
      </Campo>
      <Mensaje estado={estado} />
      <BotonEnviar className="btn-primario w-full" pendiente="Creando…">
        Crear cuenta
      </BotonEnviar>
    </form>
  );
}
