// LISTAS PROVISIONALES: reemplazar por las oficiales de la issue #110.
export const LISTAS = {
  categorias: {
    "café": ["typica", "bourbon", "pluma"],
    "miel": ["multiflora"],
    "textil": ["telar de cintura"],
  } as Record<string, string[]>,
  municipios: ["Tlaxiaco", "San Mateo Peñasco", "Santa Cruz Nundaco", "Chalcatongo"],
  /** 1: menos de 10 kg, 2: 10 a 49, 3: 50 a 199, 4: 200 o más. */
  rangos: [1, 2, 3, 4],
};
