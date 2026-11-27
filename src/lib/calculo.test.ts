import { describe, expect, it } from "vitest";
import {
  calcularPrestamo,
  dividirEnCuotas,
  generarFechas,
  hoyEn,
  sumarMeses,
  type ParametrosPrestamo,
} from "./calculo";

const base: ParametrosPrestamo = {
  monto: 100000,
  tipoInteres: "total",
  porcentaje: 20,
  seguroTipo: "porcentaje",
  seguroValor: 5,
  seguroModo: "descontado",
  numCuotas: 24,
  frecuencia: "diaria",
  fechaInicio: "2026-11-27", // viernes
  saltarDomingos: true,
};

describe("calcularPrestamo", () => {
  it("seguro descontado: el cliente recibe menos y paga monto + interés", () => {
    const r = calcularPrestamo(base);
    expect(r.interes).toBe(20000);
    expect(r.seguro).toBe(5000);
    expect(r.entregado).toBe(95000);
    expect(r.totalPagar).toBe(120000);
    expect(r.cuotas).toHaveLength(24);
    expect(r.cuotas.every((c) => c.valor === 5000)).toBe(true);
  });

  it("seguro sumado: el cliente recibe todo y el seguro se suma al total", () => {
    const r = calcularPrestamo({ ...base, seguroModo: "sumado" });
    expect(r.entregado).toBe(100000);
    expect(r.totalPagar).toBe(125000);
    expect(r.cuotas.slice(0, 23).every((c) => c.valor === 5200)).toBe(true);
    expect(r.cuotas[23].valor).toBe(5400);
    expect(r.cuotas.reduce((s, c) => s + c.valor, 0)).toBe(125000);
  });

  it("seguro fijo y sin seguro", () => {
    expect(calcularPrestamo({ ...base, seguroTipo: "fijo", seguroValor: 3000 }).entregado).toBe(97000);
    const r = calcularPrestamo({ ...base, seguroTipo: "ninguno" });
    expect(r.seguro).toBe(0);
    expect(r.entregado).toBe(100000);
  });

  it("interés por periodo: 10% mensual en 3 cuotas mensuales = 30%", () => {
    const r = calcularPrestamo({
      ...base,
      tipoInteres: "periodo",
      porcentaje: 10,
      numCuotas: 3,
      frecuencia: "mensual",
      seguroTipo: "ninguno",
    });
    expect(r.interes).toBe(30000);
    expect(r.totalPagar).toBe(130000);
  });

  it("rechaza parámetros inválidos", () => {
    expect(() => calcularPrestamo({ ...base, monto: 0 })).toThrow();
    expect(() => calcularPrestamo({ ...base, numCuotas: 0 })).toThrow();
    expect(() => calcularPrestamo({ ...base, seguroTipo: "porcentaje", seguroValor: 100 })).toThrow();
  });
});

describe("dividirEnCuotas", () => {
  it("siempre suma el total exacto", () => {
    for (const [total, n] of [
      [125000, 24],
      [100000, 7],
      [333333, 30],
      [1000, 3],
      [550, 6],
    ]) {
      const v = dividirEnCuotas(total, n, 100);
      expect(v).toHaveLength(n);
      expect(v.reduce((a, b) => a + b, 0)).toBe(total);
      expect(v.every((x) => x > 0)).toBe(true);
    }
  });
});

describe("generarFechas", () => {
  it("diaria salta domingos y festivos", () => {
    // 27 nov 2026 es viernes: sábado 28, (domingo 29 no), lunes 30, festivo 1 dic, miércoles 2 dic
    const f = generarFechas("2026-11-27", 4, "diaria", true, ["2026-12-01"]);
    expect(f).toEqual(["2026-11-28", "2026-11-30", "2026-12-02", "2026-12-03"]);
  });

  it("diaria sin saltar domingos", () => {
    expect(generarFechas("2026-11-27", 3, "diaria", false)).toEqual(["2026-11-28", "2026-11-29", "2026-11-30"]);
  });

  it("semanal mantiene el mismo día de la semana", () => {
    expect(generarFechas("2026-11-27", 3, "semanal", true)).toEqual(["2026-12-04", "2026-12-11", "2026-12-18"]);
  });

  it("mensual ajusta fin de mes", () => {
    expect(sumarMeses("2026-01-31", 1)).toBe("2026-02-28");
    expect(generarFechas("2026-01-31", 3, "mensual", false)).toEqual(["2026-02-28", "2026-03-31", "2026-04-30"]);
  });
});

describe("hoyEn", () => {
  it("usa la zona horaria de Colombia", () => {
    // 3 a.m. UTC del 28 = 10 p.m. del 27 en Bogotá
    expect(hoyEn("America/Bogota", new Date("2026-11-28T03:00:00Z"))).toBe("2026-11-27");
  });
});
