-- =====================================================================
-- RemindMe — Skema Database Supabase (PostgreSQL)
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor
-- =====================================================================

-- 1. Tabel profil & pengaturan pengguna
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  city text not null default 'Bandung',
  country text not null default 'Indonesia',
  latitude double precision,
  longitude double precision,
  timezone text not null default 'Asia/Jakarta',
  prayer_method integer not null default 20, -- 20 = Kemenag RI
  pomodoro_focus_min integer not null default 25,
  pomodoro_short_break_min integer not null default 5,
  pomodoro_long_break_min integer not null default 15,
  theme_override text check (theme_override in ('auto', 'subuh', 'siang', 'maghrib', 'malam')) default 'auto',
  google_calendar_sync boolean not null default true,
  google_calendar_id text not null default 'primary',
  updated_at timestamptz not null default now()
);

-- 2. Tabel tugas (tasks)
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  notes text,
  first_step text, -- langkah pertama 5 menit untuk tugas besar
  scheduled_date date not null default current_date,
  start_time time, -- null jika belum dijadwalkan jam pasti
  duration_minutes integer not null default 25,
  prayer_anchor text check (
    prayer_anchor in (
      'subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'
    )
  ),
  prayer_relation text check (
    prayer_relation in ('sebelum', 'sesudah')
  ),
  prayer_offset_minutes integer not null default 15,
  energy_mode text not null check (energy_mode in ('fokus', 'santai')) default 'fokus',
  estimated_pomodoros integer not null default 1,
  completed_pomodoros integer not null default 0,
  status text not null check (status in ('todo', 'in_progress', 'done', 'deferred')) default 'todo',
  reminder_minutes integer not null default 10,
  google_event_id text, -- disimpan sebagai 1 blok fokus di Google Calendar Events
  google_event_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tasks_user_date on public.tasks(user_id, scheduled_date);

-- 3. Tabel sesi Pomodoro (mencatat setiap sesi selesai untuk pola geometris & muhasabah)
create table if not exists public.pomodoro_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  mode text not null check (mode in ('focus', 'short_break', 'long_break')) default 'focus',
  duration_minutes integer not null default 25,
  completed_at timestamptz not null default now(),
  session_date date not null default current_date
);

create index if not exists idx_pomodoro_user_date on public.pomodoro_sessions(user_id, session_date);

-- 4. Tabel parkiran pikiran (catatan cepat saat timer berjalan)
create table if not exists public.parking_lot_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  content text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- 5. Tabel catatan & jejak pribadi (notes & mood tracking di profil user)
create table if not exists public.user_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  content text not null,
  mood text not null check (mood in ('tenang', 'semangat', 'bersyukur', 'lelah')) default 'tenang',
  tag text,
  note_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_notes_user_date on public.user_notes(user_id, note_date);

-- =====================================================================
-- Row Level Security (RLS)
-- =====================================================================
alter table public.user_settings enable row level security;
alter table public.tasks enable row level security;
alter table public.pomodoro_sessions enable row level security;
alter table public.parking_lot_notes enable row level security;
alter table public.user_notes enable row level security;

create policy "Users can manage own notes"
  on public.user_notes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage own settings"
  on public.user_settings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage own tasks"
  on public.tasks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage own pomodoro sessions"
  on public.pomodoro_sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage own parking lot notes"
  on public.parking_lot_notes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Trigger untuk membuat user_settings otomatis saat user baru mendaftar
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_settings (user_id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1))
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
