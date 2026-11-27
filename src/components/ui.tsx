"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import type { EstadoAccion } from "@/lib/tipos";

export function BotonEnviar({
  children,
  className = "btn-primario",
  pendiente = "Guardando…",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { pendiente?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending || props.disabled} {...props}>
      {pending ? pendiente : children}
    </button>
  );
}

export function Mensaje({ estado }: { estado: EstadoAccion | null | undefined }) {
  if (!estado) return null;
  if (estado.error)
    return (
      <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
        {estado.error}
      </p>
    );
  if (estado.mensaje)
    return (
      <p className="rounded-xl bg-marca-50 px-3 py-2 text-sm text-marca-700 dark:bg-marca-900/40 dark:text-marca-100">
        {estado.mensaje}
      </p>
    );
  return null;
}

export function Campo({
  etiqueta,
  children,
  ayuda,
  className = "",
}: {
  etiqueta: string;
  children: ReactNode;
  ayuda?: ReactNode;
  className?: string;
}) {
  return (
    <label className={"block " + className}>
      <span className="etiqueta">{etiqueta}</span>
      {children}
      {ayuda && <span className="mt-1 block text-xs text-suave">{ayuda}</span>}
    </label>
  );
}
