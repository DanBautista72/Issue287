import { test } from "node:test";
import assert from "node:assert/strict";
import { extractLot, validarLote } from "../server/ai/extractLot";

const vacio = { category: null, variety: null, location: null, volumeRange: null };

async function extraer(texto: string) {
  process.env.AI_PROVIDER = "simulated";
  const r = await extractLot(texto);
  assert.ok(r.ok);
  return r.data;
}

test("llena categoría, municipio y rango", async () => {
  assert.deepEqual(await extraer("Tengo como tres costales de café de Tlaxiaco"), {
    category: "café", variety: null, location: "Tlaxiaco", volumeRange: 3,
  });
});

test("sin datos devuelve todo vacío", async () => {
  assert.deepEqual(await extraer("Buenos días"), vacio);
});

test("descarta valores fuera de la lista", () => {
  assert.deepEqual(validarLote({ category: "oro", location: "Marte", volumeRange: 99 }), vacio);
});

test("nunca devuelve el nombre de una persona", async () => {
  const data = await extraer("Soy Persona Ficticia y tengo dos costales de café");
  assert.ok(!JSON.stringify(data).includes("Ficticia"));
  assert.deepEqual(validarLote({ name: "Persona Ficticia" }), vacio);
});
