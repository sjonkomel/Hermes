// Hermes: webhook om automatisch een laadsessie vanuit Home Assistant
// (Zaptec + prijsberekening) op te slaan.
// POST /functions/v1/record-charge
//   Header: Authorization: Bearer <WEBHOOK_TOKEN>   (zelfde secret als record-odo)
//   Body:   {
//             "vehicle_id": "<uuid>",
//             "kwh": 31.4,
//             "total_cost": 8.47,        // euro's, 0 = gratis/onbekend
//             "date": "2026-12-21",       // optioneel, default vandaag
//             "odo": 58423               // optioneel, default null
//           }
//
// Gedrag:
// - voegt een charges-rij toe (location_type "thuis", price_per_kwh afgeleid);
// - idempotent: een identieke sessie (zelfde voertuig + datum + kWh) wordt
//   overgeslagen, dus een dubbeld afgevuurde automatisering is onschadelijk;
// - schrijft optioneel een odometer-reading mee (overslaan indien ongewijzigd).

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

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  const expected = Deno.env.get("WEBHOOK_TOKEN");
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!expected || token !== expected) return json({ error: "unauthorized" }, 401);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid json" }, 400);
  }
  const vehicleId = typeof body.vehicle_id === "string" ? body.vehicle_id : "";
  const kwh = num(body.kwh);
  const total = num(body.total_cost);
  const date =
    typeof body.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
      ? body.date
      : new Date().toISOString().slice(0, 10);
  const odo = num(body.odo);

  if (!vehicleId || kwh == null || kwh <= 0) {
    return json({ error: "vehicle_id en kwh zijn verplicht (kwh > 0)" }, 400);
  }
  if (total != null && total < 0) return json({ error: "total_cost mag niet negatief" }, 400);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  const { data: vehicle, error: vError } = await supabase
    .from("vehicles")
    .select("id, user_id, name")
    .eq("id", vehicleId)
    .single();
  if (vError || !vehicle) return json({ error: "voertuig niet gevonden" }, 404);

  // idempotentie: identieke sessie (voertuig + datum + kWh) bestaat al?
  const { data: dup } = await supabase
    .from("charges")
    .select("id, kwh")
    .eq("vehicle_id", vehicleId)
    .eq("date", date)
    .eq("kwh", kwh)
    .limit(1);
  if (dup && dup.length > 0) {
    return json({ ok: true, skipped: "duplicate", vehicle: vehicle.name, date, kwh });
  }

  // laadsessie wegschrijven
  const { error } = await supabase.from("charges").insert({
    user_id: vehicle.user_id,
    vehicle_id: vehicleId,
    date,
    kwh,
    total_cost: total != null && total > 0 ? Math.round(total * 100) / 100 : null,
    price_per_kwh: total != null && total > 0 ? Math.round((total / kwh) * 10000) / 10000 : null,
    location_type: "thuis",
    odo: odo != null && odo > 0 ? Math.round(odo) : null,
    tire_season: null,
    has_trailer: false,
    has_roof_box: false,
    note: "via Zaptec (automatisch)",
  });
  if (error) return json({ error: error.message }, 500);

  // optioneel: km-stand meten (overslaan indien gelijk aan laatste meting)
  let odoInfo = "not provided";
  if (odo != null && odo > 0) {
    const { data: last } = await supabase
      .from("odometer_readings")
      .select("odo")
      .eq("vehicle_id", vehicleId)
      .order("date", { ascending: false })
      .limit(1);
    const lastRow = (last ?? [])[0] as { odo: number } | undefined;
    if (!lastRow || Number(lastRow.odo) !== Math.round(odo)) {
      await supabase.from("odometer_readings").insert({
        user_id: vehicle.user_id,
        vehicle_id: vehicleId,
        date,
        odo: Math.round(odo),
      });
      odoInfo = "inserted";
    } else {
      odoInfo = "unchanged (skipped)";
    }
  }

  return json({
    ok: true,
    inserted: {
      vehicle: vehicle.name,
      date,
      kwh,
      total_cost: total ?? null,
      odo: odoInfo,
    },
  });
});
