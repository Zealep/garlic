import { describe, expect, it } from "vitest";
import { entero, fecha, kg, soles, solesPorKg } from "./formato";

describe("formato", () => {
  it("muestra kg y soles con 2 decimales", () => {
    expect(kg(29700)).toBe("29,700.00 kg");
    expect(soles(33160)).toBe("S/ 33,160.00");
  });

  it("C.U. con los decimales del servidor", () => {
    expect(solesPorKg(2.8)).toBe("S/ 2.8000/kg");
    expect(solesPorKg(2.89, 2)).toBe("S/ 2.89/kg");
  });

  it("vacíos y fechas", () => {
    expect(soles(undefined)).toBe("—");
    expect(entero(null)).toBe("—");
    expect(fecha("2026-12-03")).toBe("03/12/2026");
    expect(fecha(undefined)).toBe("—");
  });
});
