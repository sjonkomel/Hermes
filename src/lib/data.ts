import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../supabase";
import { Vehicle, VehicleData, Fillup, Charge, Expense, OdometerReading, RecurringCost, TireChange } from "../types";

export function useVehicles() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("vehicles")
      .select("*")
      .order("created_at", { ascending: true });
    // actieve voertuigen eerst, verkochte laatste (overal dezelfde volgorde)
    if (!error)
      setVehicles(
        [...((data as unknown as Vehicle[]) ?? [])].sort(
          (a, b) => Number(b.active) - Number(a.active) || a.created_at.localeCompare(b.created_at)
        )
      );
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { vehicles, loading, refresh };
}

export function useVehicleData(vehicleId: string | null) {
  const [data, setData] = useState<VehicleData>({
    fillups: [],
    charges: [],
    expenses: [],
    odometerReadings: [],
    recurringCosts: [],
    tireChanges: [],
  });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!vehicleId) {
      setData({ fillups: [], charges: [], expenses: [], odometerReadings: [], recurringCosts: [], tireChanges: [] });
      setLoading(false);
      return;
    }
    setLoading(true);
    const [f, c, e, o, r, t] = await Promise.all([
      supabase.from("fillups").select("*").eq("vehicle_id", vehicleId).order("date"),
      supabase.from("charges").select("*").eq("vehicle_id", vehicleId).order("date"),
      supabase.from("expenses").select("*").eq("vehicle_id", vehicleId).order("date"),
      supabase.from("odometer_readings").select("*").eq("vehicle_id", vehicleId).order("date"),
      supabase.from("recurring_costs").select("*").eq("vehicle_id", vehicleId).order("start_date"),
      supabase.from("tire_changes").select("*").eq("vehicle_id", vehicleId).order("date"),
    ]);
    setData({
      fillups: (f.data as unknown as Fillup[]) ?? [],
      charges: (c.data as unknown as Charge[]) ?? [],
      expenses: (e.data as unknown as Expense[]) ?? [],
      odometerReadings: (o.data as unknown as OdometerReading[]) ?? [],
      recurringCosts: (r.data as unknown as RecurringCost[]) ?? [],
      tireChanges: (t.data as unknown as TireChange[]) ?? [],
    });
    setLoading(false);
  }, [vehicleId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { data, loading, refresh };
}


// ---- gedeelde voertuigkeuze (dashboard, tanken/laden, uitgaven) ----
let sharedVehicleId: string | null = null;
const vehicleListeners = new Set<(id: string | null) => void>();

export function selectVehicle(id: string | null) {
  sharedVehicleId = id;
  vehicleListeners.forEach((l) => l(id));
}

export function useCurrentVehicle(vehicles: Vehicle[]) {
  const [id, setId] = useState<string | null>(sharedVehicleId);
  useEffect(() => {
    vehicleListeners.add(setId);
    return () => {
      vehicleListeners.delete(setId);
    };
  }, []);
  const current = useMemo(
    () =>
      vehicles.find((v) => v.id === id) ??
      vehicles.find((v) => v.active) ??
      vehicles[0] ??
      null,
    [vehicles, id]
  );
  return { current, select: selectVehicle };
}
