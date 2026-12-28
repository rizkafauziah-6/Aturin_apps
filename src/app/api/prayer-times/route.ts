import { NextRequest, NextResponse } from "next/server";
import {
  fetchPrayerTimes,
  fetchPrayerTimesByCoords,
  getTodayISO,
} from "@/lib/prayer-times";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") || getTodayISO();
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");
  const city =
    searchParams.get("city") ||
    process.env.NEXT_PUBLIC_DEFAULT_CITY ||
    "Bandung";
  const country =
    searchParams.get("country") ||
    process.env.NEXT_PUBLIC_DEFAULT_COUNTRY ||
    "Indonesia";
  const methodParam = parseInt(searchParams.get("method") || "20", 10);
  const method = Number.isNaN(methodParam) ? 20 : methodParam;

  if (latParam && lngParam) {
    const lat = parseFloat(latParam);
    const lng = parseFloat(lngParam);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      const timings = await fetchPrayerTimesByCoords(
        date,
        lat,
        lng,
        city,
        method
      );
      return NextResponse.json(timings);
    }
  }

  const timings = await fetchPrayerTimes(date, city, country, method);
  return NextResponse.json(timings);
}
