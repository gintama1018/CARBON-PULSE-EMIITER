/**
 * Carbon Calculation Engine
 * Based on IPCC AR6 2023 + CEA 2023 regional grid data
 */

export const EMISSION_FACTORS: Record<string, { factorGPerUnit: number; unit: string; label: string; category: string; description?: string }> = {
  // TRANSPORT (gCO2e per passenger-km)
  petrol_car:       { factorGPerUnit: 192,    unit: "km",  label: "Petrol Car",           category: "TRANSPORT", description: "India average petrol car" },
  diesel_car:       { factorGPerUnit: 171,    unit: "km",  label: "Diesel Car",           category: "TRANSPORT", description: "India average diesel car" },
  motorcycle:       { factorGPerUnit: 103,    unit: "km",  label: "Motorcycle",           category: "TRANSPORT", description: "India average motorcycle" },
  bus:              { factorGPerUnit: 89,     unit: "km",  label: "Bus",                  category: "TRANSPORT", description: "Indian city bus" },
  metro_rail:       { factorGPerUnit: 41,     unit: "km",  label: "Metro / Suburban Rail",category: "TRANSPORT", description: "Electric metro" },
  domestic_flight:  { factorGPerUnit: 255,    unit: "km",  label: "Domestic Flight",      category: "TRANSPORT", description: "Includes RFI 1.9x multiplier" },
  intl_flight_eco:  { factorGPerUnit: 195,    unit: "km",  label: "International Flight (Economy)", category: "TRANSPORT" },
  bicycle:          { factorGPerUnit: 0,      unit: "km",  label: "Bicycle / Walking",    category: "TRANSPORT" },
  electric_car:     { factorGPerUnit: 67,     unit: "km",  label: "Electric Car",         category: "TRANSPORT", description: "India grid-charged EV" },
  autorickshaw:     { factorGPerUnit: 78,     unit: "km",  label: "Auto-rickshaw (CNG)",  category: "TRANSPORT" },

  // FOOD (gCO2e per kg)
  beef:             { factorGPerUnit: 99500,  unit: "kg",  label: "Beef",                 category: "FOOD" },
  lamb:             { factorGPerUnit: 39200,  unit: "kg",  label: "Lamb / Mutton",        category: "FOOD" },
  pork:             { factorGPerUnit: 12100,  unit: "kg",  label: "Pork",                 category: "FOOD" },
  chicken:          { factorGPerUnit: 9870,   unit: "kg",  label: "Chicken",              category: "FOOD" },
  fish_wild:        { factorGPerUnit: 5100,   unit: "kg",  label: "Fish (Wild Caught)",   category: "FOOD" },
  dairy_milk:       { factorGPerUnit: 3200,   unit: "kg",  label: "Dairy / Milk",         category: "FOOD", description: "1 litre ≈ 1 kg" },
  eggs:             { factorGPerUnit: 4500,   unit: "dozen", label: "Eggs",               category: "FOOD" },
  rice:             { factorGPerUnit: 4450,   unit: "kg",  label: "Rice (Indian Paddy)",  category: "FOOD", description: "Methane-intensive paddy" },
  legumes:          { factorGPerUnit: 2000,   unit: "kg",  label: "Legumes / Pulses",     category: "FOOD" },
  vegetables_local: { factorGPerUnit: 980,    unit: "kg",  label: "Vegetables (Local)",   category: "FOOD" },
  vegetables_import:{ factorGPerUnit: 2100,   unit: "kg",  label: "Vegetables (Imported)",category: "FOOD" },

  // ENERGY (gCO2e per unit)
  electricity_in:   { factorGPerUnit: 820,    unit: "kWh", label: "Electricity (India Grid)",        category: "ENERGY", description: "CEA 2023 national average" },
  electricity_raj:  { factorGPerUnit: 890,    unit: "kWh", label: "Electricity (Rajasthan Grid)",     category: "ENERGY" },
  electricity_mah:  { factorGPerUnit: 730,    unit: "kWh", label: "Electricity (Maharashtra Grid)",   category: "ENERGY" },
  natural_gas:      { factorGPerUnit: 2204,   unit: "m³",  label: "Piped Natural Gas",               category: "ENERGY" },
  lpg_cylinder:     { factorGPerUnit: 44100,  unit: "cylinder", label: "LPG Cylinder (14.2 kg)",     category: "ENERGY" },

  // SHOPPING (gCO2e per item)
  cotton_tshirt:    { factorGPerUnit: 10000,  unit: "item", label: "Cotton T-Shirt",      category: "SHOPPING" },
  jeans:            { factorGPerUnit: 33000,  unit: "item", label: "Jeans (Denim)",        category: "SHOPPING" },
  smartphone:       { factorGPerUnit: 70000,  unit: "item", label: "Smartphone (New)",     category: "SHOPPING" },
  laptop:           { factorGPerUnit: 350000, unit: "item", label: "Laptop (New)",          category: "SHOPPING" },
  shoes:            { factorGPerUnit: 14000,  unit: "item", label: "Shoes (Leather)",       category: "SHOPPING" },

  // WASTE (gCO2e per kg)
  landfill_waste:   { factorGPerUnit: 467,    unit: "kg",  label: "General Landfill Waste", category: "WASTE" },
  food_waste:       { factorGPerUnit: 750,    unit: "kg",  label: "Food Waste (Landfill)",  category: "WASTE" },
};

export function calculateCo2Grams(subcategory: string, quantity: number): number {
  const factor = EMISSION_FACTORS[subcategory];
  if (!factor) return 0;
  return factor.factorGPerUnit * quantity;
}

export function compareTransportModes(distanceKm: number): Array<{ subcategory: string; label: string; co2Grams: number }> {
  const transportKeys = ["bicycle", "metro_rail", "bus", "motorcycle", "electric_car", "petrol_car", "diesel_car", "domestic_flight"];
  return transportKeys.map((key) => ({
    subcategory: key,
    label: EMISSION_FACTORS[key].label,
    co2Grams: Math.round(calculateCo2Grams(key, distanceKm)),
  }));
}
