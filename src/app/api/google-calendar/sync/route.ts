import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

const syncPayloadSchema = z.object({
  title: z.string().min(1),
  notes: z.string().optional(),
  firstStep: z.string().optional(),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  durationMinutes: z.number().int().min(5).max(480).default(25),
  reminderMinutes: z.number().int().min(0).max(1440).default(10),
  timezone: z.string().default("Asia/Jakarta"),
  calendarId: z.string().default("primary"),
  googleEventId: z.string().nullable().optional(),
  providerToken: z.string().optional(),
});

/**
 * Sinkronkan satu blok fokus tugas ke Google Calendar Events API
 * (bukan Google Tasks, karena API Tasks tidak menyimpan jam jatuh tempo).
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = syncPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data tugas tidak valid.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    let accessToken = data.providerToken;

    if (!accessToken && isSupabaseServerConfigured()) {
      const supabase = await createServerSupabaseClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      accessToken = session?.provider_token ?? undefined;
    }

    if (!accessToken) {
      return NextResponse.json(
        {
          synced: false,
          reason: "missing_google_token",
          message:
            "Login dengan Google (dengan izin Google Calendar) untuk menyinkronkan tugas otomatis sebagai event.",
        },
        { status: 200 }
      );
    }

    // Hitung start & end tanpa bergantung pada timezone server (aman di Vercel UTC!)
    const [sy, sm, sd] = data.scheduledDate.split("-").map(Number);
    const [sh, smin] = data.startTime.split(":").map(Number);
    const pad = (n: number) => String(n).padStart(2, "0");

    const startLocalISO = `${sy}-${pad(sm)}-${pad(sd)}T${pad(sh)}:${pad(
      smin
    )}:00`;

    const endUTC = new Date(
      Date.UTC(sy, sm - 1, sd, sh, smin + data.durationMinutes, 0)
    );
    const endLocalISO = `${endUTC.getUTCFullYear()}-${pad(
      endUTC.getUTCMonth() + 1
    )}-${pad(endUTC.getUTCDate())}T${pad(endUTC.getUTCHours())}:${pad(
      endUTC.getUTCMinutes()
    )}:00`;

    const descriptionParts = [
      data.notes || "",
      data.firstStep ? `Langkah pertama (5 mnt): ${data.firstStep}` : "",
      "Dibuat otomatis oleh Aturin (1 blok fokus per tugas).",
    ].filter(Boolean);

    const eventBody = {
      summary: data.title,
      description: descriptionParts.join("\n\n"),
      start: {
        dateTime: startLocalISO,
        timeZone: data.timezone,
      },
      end: {
        dateTime: endLocalISO,
        timeZone: data.timezone,
      },
      reminders: {
        useDefault: false,
        overrides: [{ method: "popup", minutes: data.reminderMinutes }],
      },
    };

    const calendarId = encodeURIComponent(data.calendarId || "primary");
    const isUpdate = Boolean(data.googleEventId);
    const endpoint = isUpdate
      ? `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${encodeURIComponent(
          data.googleEventId as string
        )}`
      : `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`;

    const googleRes = await fetch(endpoint, {
      method: isUpdate ? "PATCH" : "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(eventBody),
    });

    if (!googleRes.ok) {
      const errText = await googleRes.text();
      return NextResponse.json(
        {
          synced: false,
          reason: "google_api_error",
          message: "Gagal menyinkronkan ke Google Calendar.",
          details: errText,
        },
        { status: googleRes.status }
      );
    }

    const event = await googleRes.json();
    return NextResponse.json({
      synced: true,
      eventId: event.id,
      htmlLink: event.htmlLink,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        synced: false,
        reason: "unexpected_error",
        message: error instanceof Error ? error.message : "Terjadi kesalahan.",
      },
      { status: 500 }
    );
  }
}
