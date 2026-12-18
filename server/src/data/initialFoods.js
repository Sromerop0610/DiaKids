import { FOOD_CATEGORY } from "../models/food.js";

// Origen de los datos del catálogo (criterio de DKS-S3-03).
//
// Los nombres, las porciones y los gramos de hidratos son DATOS FICTICIOS DE
// PROTOTIPO inspirados en el orden de magnitud de las tablas públicas de
// raciones de hidratos (Fundación para la Diabetes y SED). No se han copiado
// valores de una tabla concreta y no sirven para uso clínico ni para calcular
// dosis. Antes de usar el catálogo con datos reales hay que sustituirlo por
// una fuente revisada por el equipo (ver DKS-S4-02).
export const INITIAL_FOODS_SOURCE_NOTE =
  "Datos ficticios de prototipo inspirados en tablas públicas de raciones de hidratos; no son de uso clínico.";

export const INITIAL_FOODS = Object.freeze([
  {
    slug: "leche-entera-vaso",
    name: "Leche entera",
    category: FOOD_CATEGORY.BREAKFAST,
    portionLabel: "1 vaso (200 ml)",
    carbsPerPortion: 10,
  },
  {
    slug: "tostada-pan-blanco",
    name: "Tostada de pan blanco",
    category: FOOD_CATEGORY.BREAKFAST,
    portionLabel: "1 tostada (30 g)",
    carbsPerPortion: 15,
  },
  {
    slug: "cereales-copos-de-maiz",
    name: "Cereales de copos de maíz",
    category: FOOD_CATEGORY.BREAKFAST,
    portionLabel: "1 cuenco (30 g)",
    carbsPerPortion: 25,
  },
  {
    slug: "yogur-natural",
    name: "Yogur natural",
    category: FOOD_CATEGORY.BREAKFAST,
    portionLabel: "1 yogur (125 g)",
    carbsPerPortion: 7,
  },
  {
    slug: "zumo-de-naranja",
    name: "Zumo de naranja",
    category: FOOD_CATEGORY.BREAKFAST,
    portionLabel: "1 vaso (200 ml)",
    carbsPerPortion: 20,
  },
  {
    slug: "manzana",
    name: "Manzana",
    category: FOOD_CATEGORY.FRUIT,
    portionLabel: "1 manzana mediana (150 g)",
    carbsPerPortion: 15,
  },
  {
    slug: "platano",
    name: "Plátano",
    category: FOOD_CATEGORY.FRUIT,
    portionLabel: "1 plátano mediano (100 g)",
    carbsPerPortion: 20,
  },
  {
    slug: "naranja",
    name: "Naranja",
    category: FOOD_CATEGORY.FRUIT,
    portionLabel: "1 naranja mediana (150 g)",
    carbsPerPortion: 12,
  },
  {
    slug: "pera",
    name: "Pera",
    category: FOOD_CATEGORY.FRUIT,
    portionLabel: "1 pera mediana (150 g)",
    carbsPerPortion: 15,
  },
  {
    slug: "fresas",
    name: "Fresas",
    category: FOOD_CATEGORY.FRUIT,
    portionLabel: "1 bol (100 g)",
    carbsPerPortion: 6,
  },
  {
    slug: "arroz-blanco-cocido",
    name: "Arroz blanco cocido",
    category: FOOD_CATEGORY.MEAL,
    portionLabel: "1 plato (150 g)",
    carbsPerPortion: 42,
  },
  {
    slug: "pasta-cocida",
    name: "Pasta cocida",
    category: FOOD_CATEGORY.MEAL,
    portionLabel: "1 plato (150 g)",
    carbsPerPortion: 40,
  },
  {
    slug: "lentejas-cocidas",
    name: "Lentejas cocidas",
    category: FOOD_CATEGORY.MEAL,
    portionLabel: "1 plato (200 g)",
    carbsPerPortion: 30,
  },
  {
    slug: "patata-cocida",
    name: "Patata cocida",
    category: FOOD_CATEGORY.MEAL,
    portionLabel: "1 patata mediana (150 g)",
    carbsPerPortion: 25,
  },
  {
    slug: "pan-integral",
    name: "Pan integral",
    category: FOOD_CATEGORY.SNACK,
    portionLabel: "1 rebanada (30 g)",
    carbsPerPortion: 14,
  },
  {
    slug: "galletas-tipo-maria",
    name: "Galletas tipo María",
    category: FOOD_CATEGORY.SNACK,
    portionLabel: "3 galletas (21 g)",
    carbsPerPortion: 15,
  },
  {
    slug: "batido-de-cacao",
    name: "Batido de cacao",
    category: FOOD_CATEGORY.SNACK,
    portionLabel: "1 vaso (200 ml)",
    carbsPerPortion: 22,
  },
  {
    slug: "almendras",
    name: "Almendras",
    category: FOOD_CATEGORY.SNACK,
    portionLabel: "1 puñado (20 g)",
    carbsPerPortion: 3,
  },
]);
