import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import {
  useListEmissionFactors,
  getListEmissionFactorsQueryKey,
  useCreateActivity,
  usePreviewTransport,
  getListActivitiesQueryKey,
  getGetDashboardSummaryQueryKey,
  getGetStreakQueryKey,
  ActivityInputCategory,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { motion } from "framer-motion";
import { Car, Utensils, Zap, ShoppingBag, Trash2, ArrowRight, Leaf } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const CATEGORIES = [
  { value: "TRANSPORT", label: "Transport", icon: Car },
  { value: "FOOD", label: "Food", icon: Utensils },
  { value: "ENERGY", label: "Energy", icon: Zap },
  { value: "SHOPPING", label: "Shopping", icon: ShoppingBag },
  { value: "WASTE", label: "Waste", icon: Trash2 },
];

export default function LogPage() {
  const [category, setCategory] = useState<string>("");
  const [subcategory, setSubcategory] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: factors } = useListEmissionFactors({
    query: { queryKey: getListEmissionFactorsQueryKey() },
  });

  const createActivity = useCreateActivity();
  const previewTransport = usePreviewTransport();

  const filteredFactors = factors?.filter((f) => f.category === category) ?? [];
  const selectedFactor = factors?.find((f) => f.subcategory === subcategory);

  // Reset subcategory when category changes
  useEffect(() => {
    setSubcategory("");
    setQuantity("");
  }, [category]);

  // Live preview for transport
  useEffect(() => {
    if (category === "TRANSPORT" && subcategory && quantity && parseFloat(quantity) > 0) {
      previewTransport.mutate({
        data: { subcategory, distanceKm: parseFloat(quantity) },
      });
    }
  }, [subcategory, quantity, category]);

  const estimatedCo2Kg =
    category === "TRANSPORT" && previewTransport.data
      ? previewTransport.data.co2Grams / 1000
      : selectedFactor && quantity
      ? (selectedFactor.factorGPerUnit * parseFloat(quantity || "0")) / 1000
      : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!category || !subcategory || !quantity) return;

    createActivity.mutate(
      {
        data: {
          category: category as ActivityInputCategory,
          subcategory,
          quantity: parseFloat(quantity),
          unit: selectedFactor?.unit ?? "unit",
          description: description || undefined,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListActivitiesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetStreakQueryKey() });
          toast({ title: "Activity logged", description: `${(estimatedCo2Kg ?? 0).toFixed(2)} kg CO2e recorded.` });
          setLocation("/");
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to log activity.", variant: "destructive" });
        },
      }
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto space-y-8"
    >
      <div>
        <h1 className="text-3xl font-serif font-bold text-foreground">Log Activity</h1>
        <p className="text-muted-foreground mt-1">Record a carbon-producing activity.</p>
      </div>

      {/* Category selector */}
      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle className="text-base">Select Category</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {CATEGORIES.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                data-testid={`category-${value}`}
                onClick={() => setCategory(value)}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${
                  category === value
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/50 bg-muted/30 text-muted-foreground hover:border-border hover:text-foreground"
                }`}
              >
                <Icon className="w-6 h-6" />
                <span className="text-xs font-medium">{label}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {category && (
        <motion.form
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSubmit}
          className="space-y-6"
        >
          <Card className="border-border/50 bg-card/50">
            <CardHeader>
              <CardTitle className="text-base">Activity Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="subcategory">Subcategory</Label>
                <Select value={subcategory} onValueChange={setSubcategory}>
                  <SelectTrigger id="subcategory" data-testid="select-subcategory">
                    <SelectValue placeholder="Choose activity type..." />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredFactors.map((f) => (
                      <SelectItem key={f.subcategory} value={f.subcategory}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {subcategory && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                  <Label htmlFor="quantity">
                    {category === "TRANSPORT" ? "Distance" : "Quantity"}{" "}
                    {selectedFactor && (
                      <span className="text-muted-foreground font-normal">
                        ({selectedFactor.unit})
                      </span>
                    )}
                  </Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder={category === "TRANSPORT" ? "e.g. 15.5" : "e.g. 1"}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    required
                    data-testid="input-quantity"
                  />
                </motion.div>
              )}

              <div className="space-y-2">
                <Label htmlFor="description">
                  Note <span className="text-muted-foreground font-normal">(optional)</span>
                </Label>
                <Input
                  id="description"
                  placeholder="e.g. Commute to work"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  data-testid="input-description"
                />
              </div>
            </CardContent>
          </Card>

          {/* CO2 Preview */}
          {estimatedCo2Kg !== null && quantity && (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-xl border border-primary/30 bg-primary/5 p-5 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <Leaf className="w-6 h-6 text-primary" />
                <div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">Estimated CO2e</div>
                  <div className="text-2xl font-bold text-foreground">
                    {estimatedCo2Kg.toFixed(2)}{" "}
                    <span className="text-base font-normal text-muted-foreground">kg</span>
                  </div>
                </div>
              </div>
              <div className="text-xs text-muted-foreground text-right">
                Based on IPCC AR6<br />2023 factors
              </div>
            </motion.div>
          )}

          {/* Transport comparison */}
          {category === "TRANSPORT" && previewTransport.data?.allModes && quantity && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Card className="border-border/50 bg-card/50">
                <CardHeader>
                  <CardTitle className="text-sm text-muted-foreground font-medium uppercase tracking-wider">
                    Mode Comparison for {quantity} km
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {previewTransport.data.allModes
                      .sort((a, b) => a.co2Grams - b.co2Grams)
                      .map((mode) => {
                        const modes = previewTransport.data?.allModes ?? [];
                        const maxCo2 = Math.max(...modes.map((m) => m.co2Grams));
                        const pct = maxCo2 > 0 ? (mode.co2Grams / maxCo2) * 100 : 0;
                        const isSelected = mode.subcategory === subcategory;
                        return (
                          <div
                            key={mode.subcategory}
                            className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${isSelected ? "bg-primary/10" : ""}`}
                          >
                            <div className="w-28 text-xs text-muted-foreground truncate">{mode.label}</div>
                            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${isSelected ? "bg-primary" : "bg-muted-foreground/30"}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="w-16 text-right text-xs font-medium text-muted-foreground">
                              {(mode.co2Grams / 1000).toFixed(2)} kg
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          <Button
            type="submit"
            size="lg"
            className="w-full h-12 text-base font-medium"
            disabled={!subcategory || !quantity || createActivity.isPending}
            data-testid="button-submit-activity"
          >
            {createActivity.isPending ? "Logging..." : "Log Activity"}
            {!createActivity.isPending && <ArrowRight className="w-4 h-4 ml-2" />}
          </Button>
        </motion.form>
      )}
    </motion.div>
  );
}
