import Link from "next/link";
import type { ReactNode } from "react";
import type { EstadoPrestamo } from "@/lib/tipos";

export function Encabezado({
  titulo,
  subtitulo,
  accion,
  volver,
}: {
  titulo: string;
  subtitulo?: ReactNode;
  accion?: ReactNode;
  volver?: string;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {volver && (
          <Link href={volver} className="mb-1 inline-block text-sm text-marca-600 hover:underline">
            ← Volver
          </Link>
        )}
        <h1 className="truncate text-2xl font-bold tracking-tight">{titulo}</h1>
        {subtitulo && <p className="text-sm text-suave">{subtitulo}</p>}
      </div>
      {accion}
    </div>
  );
}

export function Dato({ etiqueta, valor, destacado }: { etiqueta: string; valor: ReactNode; destacado?: boolean }) {
  return (
    <div className="min-w-0">
      <div className="text-xs uppercase tracking-wide text-suave">{etiqueta}</div>
      <div className={"truncate font-semibold " + (destacado ? "text-xl" : "")}>{valor}</div>
    </div>
  );
}

export function Vacio({ children }: { children: ReactNode }) {
  return <div className="tarjeta py-10 text-center text-suave">{children}</div>;
}

const COLORES_ESTADO: Record<EstadoPrestamo, string> = {
  pendiente: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  activo: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200",
  pagado: "bg-marca-100 text-marca-700 dark:bg-marca-900/40 dark:text-marca-100",
  anulado: "bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
};

export function EtiquetaEstado({ estado }: { estado: EstadoPrestamo }) {
  return (
    <span className={"rounded-full px-2 py-0.5 text-xs font-semibold capitalize " + COLORES_ESTADO[estado]}>
      {estado}
    </span>
  );
}

export function Insignia({ children, color = "gris" }: { children: ReactNode; color?: "gris" | "rojo" | "verde" | "ambar" }) {
  const c = {
    gris: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    rojo: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    verde: "bg-marca-100 text-marca-700 dark:bg-marca-900/40 dark:text-marca-100",
    ambar: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  }[color];
  return <span className={"rounded-full px-2 py-0.5 text-xs font-semibold " + c}>{children}</span>;
}

export function Barra({ valor, total }: { valor: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((valor / total) * 100)) : 0;
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-fondo">
      <div className="h-full rounded-full bg-marca-500" style={{ width: pct + "%" }} />
    </div>
  );
}
