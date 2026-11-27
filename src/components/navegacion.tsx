"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Marca } from "./marca";
import { cerrarSesion } from "@/lib/acciones/auth";

type Item = { href: string; etiqueta: string; icono: string; soloAdmin?: boolean };

const ITEMS: Item[] = [
  { href: "/hoy", etiqueta: "Hoy", icono: "M3 10h18M7 3v4m10-4v4M5 6h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm4 9 2 2 4-4" },
  { href: "/clientes", etiqueta: "Clientes", icono: "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1m18 0v-1a4 4 0 0 0-3-3.87M15 3.13a4 4 0 0 1 0 7.75M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" },
  { href: "/prestamos", etiqueta: "Préstamos", icono: "M12 2v20m5-17H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" },
  { href: "/caja", etiqueta: "Caja", icono: "M3 7h18v12H3zM3 7l2-4h14l2 4M12 11v4m-2-2h4" },
  { href: "/rutas", etiqueta: "Rutas", icono: "M9 20 3 17V4l6 3m0 13 6-3m-6 3V7m6 10 6 3V7l-6-3m0 13V4M9 7l6-3", soloAdmin: true },
  { href: "/usuarios", etiqueta: "Cobradores", icono: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0", soloAdmin: true },
  { href: "/configuracion", etiqueta: "Configuración", icono: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2.1-1.6-2-3.5-2.5 1a7.3 7.3 0 0 0-2-1.2L14.5 3h-4l-.4 2.5a7.3 7.3 0 0 0-2 1.2l-2.5-1-2 3.5 2.1 1.6a7.4 7.4 0 0 0 0 2.4l-2.1 1.6 2 3.5 2.5-1a7.3 7.3 0 0 0 2 1.2l.4 2.5h4l.4-2.5a7.3 7.3 0 0 0 2-1.2l2.5 1 2-3.5-2.1-1.6c.1-.4.1-.8.1-1.2Z", soloAdmin: true },
];

function Icono({ d, className = "size-6" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={d} />
    </svg>
  );
}

const ICONO_MAS = "M4 6h16M4 12h16M4 18h16";
const ICONO_SALIR = "M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3";

export function Navegacion({ esAdmin, nombre, empresa }: { esAdmin: boolean; nombre: string; empresa: string }) {
  const ruta = usePathname();
  const items = ITEMS.filter((i) => esAdmin || !i.soloAdmin);
  const activo = (href: string) => ruta === href || ruta.startsWith(href + "/");
  const principales = items.slice(0, 4);
  const masActivo = ruta === "/mas" || items.slice(4).some((i) => activo(i.href));

  return (
    <>
      {/* Barra lateral: tablet horizontal y computador */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-borde bg-superficie p-4 lg:flex">
        <Marca className="mb-1 px-2" />
        <p className="mb-6 truncate px-2 text-sm text-suave">{empresa}</p>
        <nav className="flex flex-1 flex-col gap-1">
          {items.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              className={
                "flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium transition " +
                (activo(i.href) ? "bg-marca-50 text-marca-700 dark:bg-marca-900/40 dark:text-marca-100" : "text-suave hover:bg-fondo hover:text-texto")
              }
            >
              <Icono d={i.icono} className="size-5" />
              {i.etiqueta}
            </Link>
          ))}
        </nav>
        <div className="border-t border-borde pt-3">
          <p className="truncate px-3 text-sm font-semibold">{nombre}</p>
          <p className="mb-2 px-3 text-xs text-suave">{esAdmin ? "Administrador" : "Cobrador"}</p>
          <form action={cerrarSesion}>
            <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-suave hover:bg-fondo hover:text-texto">
              <Icono d={ICONO_SALIR} className="size-5" />
              Salir
            </button>
          </form>
        </div>
      </aside>

      {/* Barra inferior: celular y tablet vertical */}
      <nav className="pb-nav fixed inset-x-0 bottom-0 z-30 border-t border-borde bg-superficie/95 backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-2xl grid-cols-5">
          {principales.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              className={"flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium " + (activo(i.href) ? "text-marca-600" : "text-suave")}
            >
              <Icono d={i.icono} />
              {i.etiqueta}
            </Link>
          ))}
          <Link
            href="/mas"
            className={"flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium " + (masActivo ? "text-marca-600" : "text-suave")}
          >
            <Icono d={ICONO_MAS} />
            Más
          </Link>
        </div>
      </nav>
    </>
  );
}

export function MenuMas({ esAdmin, nombre, empresa }: { esAdmin: boolean; nombre: string; empresa: string }) {
  const items = ITEMS.filter((i) => esAdmin || !i.soloAdmin).slice(4);
  return (
    <div className="space-y-4">
      <div className="tarjeta">
        <p className="font-semibold">{nombre}</p>
        <p className="text-sm text-suave">
          {esAdmin ? "Administrador" : "Cobrador"} · {empresa}
        </p>
      </div>
      {items.length > 0 && (
        <div className="tarjeta divide-y divide-borde p-0">
          {items.map((i) => (
            <Link key={i.href} href={i.href} className="flex items-center gap-3 px-4 py-3.5 font-medium">
              <Icono d={i.icono} className="size-5 text-suave" />
              {i.etiqueta}
            </Link>
          ))}
        </div>
      )}
      <form action={cerrarSesion}>
        <button className="btn-secundario w-full">
          <Icono d={ICONO_SALIR} className="size-5" />
          Salir
        </button>
      </form>
    </div>
  );
}
