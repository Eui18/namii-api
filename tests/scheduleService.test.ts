import { test } from "node:test";
import assert from "node:assert/strict";
import { getMexicoCityDateTime, ScheduleService } from "../src/services/scheduleService";
import { BusinessHours } from "../src/models/businessHours";

const scheduleService = new ScheduleService();

test("getMexicoCityDateTime: convierte UTC a día y hora de México", () => {
  const result = getMexicoCityDateTime(new Date("2026-06-02T02:00:00Z"));

  assert.equal(result.dayOfWeek, 1);
  assert.equal(result.timeString, "20:00:00");
});

test("isEstablishmentOpen: horario diurno dentro de horario está abierto", () => {
  const hours: BusinessHours[] = [
    { establishmentId: 1, dayOfWeek: 1, opensAt: "09:00:00", closesAt: "18:00:00", isClosed: false }
  ];

  const dateInside = new Date("2026-06-01T17:00:00Z");
  assert.equal(scheduleService.isEstablishmentOpen(hours, dateInside), true);
});

test("isEstablishmentOpen: borde exacto de apertura (09:00:00) está abierto", () => {
  const hours: BusinessHours[] = [
    { establishmentId: 1, dayOfWeek: 1, opensAt: "09:00:00", closesAt: "18:00:00", isClosed: false }
  ];

  const exactOpen = new Date("2026-06-01T15:00:00Z");
  assert.equal(scheduleService.isEstablishmentOpen(hours, exactOpen), true);
});

test("isEstablishmentOpen: borde exacto de cierre (18:00:00) está cerrado por ser exclusivo", () => {
  const hours: BusinessHours[] = [
    { establishmentId: 1, dayOfWeek: 1, opensAt: "09:00:00", closesAt: "18:00:00", isClosed: false }
  ];

  const exactClose = new Date("2026-06-02T00:00:00Z");
  assert.equal(scheduleService.isEstablishmentOpen(hours, exactClose), false);
});

test("isEstablishmentOpen: antes de la apertura está cerrado", () => {
  const hours: BusinessHours[] = [
    { establishmentId: 1, dayOfWeek: 1, opensAt: "09:00:00", closesAt: "18:00:00", isClosed: false }
  ];

  const early = new Date("2026-06-01T13:00:00Z");
  assert.equal(scheduleService.isEstablishmentOpen(hours, early), false);
});

test("isEstablishmentOpen: día marcado como cerrado está cerrado", () => {
  const hours: BusinessHours[] = [
    { establishmentId: 1, dayOfWeek: 1, opensAt: null, closesAt: null, isClosed: true }
  ];

  const noon = new Date("2026-06-01T18:00:00Z");
  assert.equal(scheduleService.isEstablishmentOpen(hours, noon), false);
});

test("isEstablishmentOpen: sin horarios configurados está cerrado", () => {
  const noon = new Date("2026-06-01T18:00:00Z");
  assert.equal(scheduleService.isEstablishmentOpen([], noon), false);
});

test("isEstablishmentOpen: un día sin horario configurado está cerrado", () => {
  const hours: BusinessHours[] = [
    { establishmentId: 1, dayOfWeek: 2, opensAt: "09:00:00", closesAt: "18:00:00", isClosed: false }
  ];

  const mondayNoon = new Date("2026-06-01T18:00:00Z");
  assert.equal(scheduleService.isEstablishmentOpen(hours, mondayNoon), false);
});

test("isEstablishmentOpen: horario nocturno en la noche del mismo día está abierto", () => {
  const hours: BusinessHours[] = [
    { establishmentId: 1, dayOfWeek: 5, opensAt: "19:00:00", closesAt: "03:00:00", isClosed: false }
  ];

  const fridayNight = new Date("2026-06-06T03:30:00Z");
  assert.equal(scheduleService.isEstablishmentOpen(hours, fridayNight), true);
});

test("isEstablishmentOpen: madrugada del día siguiente con turno nocturno previo está abierto", () => {
  const hours: BusinessHours[] = [
    { establishmentId: 1, dayOfWeek: 5, opensAt: "19:00:00", closesAt: "03:00:00", isClosed: false },
    { establishmentId: 1, dayOfWeek: 6, opensAt: "12:00:00", closesAt: "22:00:00", isClosed: false }
  ];

  const saturdayDawn = new Date("2026-06-06T07:30:00Z");
  assert.equal(scheduleService.isEstablishmentOpen(hours, saturdayDawn), true);
});

test("isEstablishmentOpen: madrugada cuando el día anterior estaba cerrado da cerrado", () => {
  const hours: BusinessHours[] = [
    { establishmentId: 1, dayOfWeek: 5, opensAt: null, closesAt: null, isClosed: true },
    { establishmentId: 1, dayOfWeek: 6, opensAt: "12:00:00", closesAt: "22:00:00", isClosed: false }
  ];

  const saturdayDawn = new Date("2026-06-06T07:30:00Z");
  assert.equal(scheduleService.isEstablishmentOpen(hours, saturdayDawn), false);
});

test("isEstablishmentOpen: el domingo por la noche enlaza con el lunes de madrugada", () => {
  const hours: BusinessHours[] = [
    { establishmentId: 1, dayOfWeek: 7, opensAt: "20:00:00", closesAt: "02:00:00", isClosed: false },
    { establishmentId: 1, dayOfWeek: 1, opensAt: "12:00:00", closesAt: "22:00:00", isClosed: false }
  ];

  const mondayDawn = new Date("2026-06-01T07:30:00Z");
  assert.equal(scheduleService.isEstablishmentOpen(hours, mondayDawn), true);
});

test("isEstablishmentOpen: respeta cambio de día en America/Mexico_City", () => {
  const hours: BusinessHours[] = [
    { establishmentId: 1, dayOfWeek: 1, opensAt: "09:00:00", closesAt: "18:00:00", isClosed: false },
    { establishmentId: 1, dayOfWeek: 2, opensAt: "10:00:00", closesAt: "19:00:00", isClosed: false }
  ];

  const mondayNightUTC = new Date("2026-06-02T02:00:00Z");
  assert.equal(scheduleService.isEstablishmentOpen(hours, mondayNightUTC), false);

  const tuesdayMorning = new Date("2026-06-02T17:00:00Z");
  assert.equal(scheduleService.isEstablishmentOpen(hours, tuesdayMorning), true);
});