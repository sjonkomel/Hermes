// Hermes: webhook om een kilometerstand vanuit Home Assistant op te slaan.
// POST /functions/v1/record-odo
//   Header: Authorization: Bearer <WEBHOOK_TOKEN>   (secret van de functie)
//   Body:   { "vehicle_id": "<uuid>", "odo": 12345 }
//
// Gedrag:
// - voegt een odometer_readings-rij toe met datum = vandaag;
// - slaat de meting over als de stand gelijk is aan de laatste meting;
// - gebruikt de service-role key en schrijft user_id zelf (auth.uid()
//   bestaat niet in een functie-context), RLS wordt daarmee omzeild maar
//   de bearer-token beschermt het endpoint.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  // 1) bearer-token
  const expected = Deno.env.get("WEBHOOK_TOKEN");
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!expected || token !== expected) return json({ error: "unauthorized" }, 401);

  // 2) payload
  let body: { vehicle_id?: string; odo?: number | string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid json" }, 400);
  }
  const odo = typeof body.odo === "string" ? Number(body.odo) : body.odo;
  const vehicleId = body.vehicle_id;
  if (!vehicleId || typeof odo !== "number" || !Number.isFinite(odo) || odo <= 0) {
    return json({ error: "vehicle_id en odo zijn verplicht (odo > 0)" }, 400);
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  // 3) voertuig ophalen (voor user_id; haalt ook ongeldige vehicle_id's af)
  const { data: vehicle, error: vError } = await supabase
    .from("vehicles")
    .select("id, user_id, name")
    .eq("id", vehicleId)
    .single();
  if (vError || !vehicle) return json({ error: "voertuig niet gevonden" }, 404);

  // 4) dedupe: overslaan als de stand niet is gewijzigd
  const { data: last } = await supabase
    .from("odometer_readings")
    .select("odo, date")
    .eq("vehicle_id", vehicleId)
    .order("date", { ascending: false })
    .limit(1);
  const lastRow = (last ?? [])[0] as { odo: number; date: string } | undefined;
  if (lastRow && Number(lastRow.odo) === odo) {
    return json({ ok: true, skipped: "unchanged", vehicle: vehicle.name, odo });
  }
  if (lastRow && Number(lastRow.odo) > odo) {
    // stand loopt niet achteruit: wel opslaan, maar markeren
    console.warn(`odo achteruit: ${lastRow.odo} -> ${odo}`);
  }

  // 5) wegschrijven
  const today = new Date().toISOString().slice(0, 10);
  const { error } = await supabase.from("odometer_readings").insert({
    user_id: vehicle.user_id,
    vehicle_id: vehicleId,
    date: today,
    odo: Math.round(odo),
  });
  if (error) return json({ error: error.message }, 500);

  return json({ ok: true, inserted: { vehicle: vehicle.name, odo: Math.round(odo), date: today } });
});
