import { Router } from "express";
import { EMISSION_FACTORS } from "../services/carbonCalc";

const router = Router();

// GET /emission-factors
router.get("/emission-factors", (_req, res) => {
  const factors = Object.entries(EMISSION_FACTORS).map(([subcategory, factor]) => ({
    id: subcategory,
    subcategory,
    category: factor.category,
    factorGPerUnit: factor.factorGPerUnit,
    unit: factor.unit,
    label: factor.label,
    description: factor.description ?? null,
  }));
  res.json(factors);
});

export default router;
