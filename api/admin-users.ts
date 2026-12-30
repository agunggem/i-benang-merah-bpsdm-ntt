import { createClient } from '@supabase/supabase-js';

const ALLOWED_ROLES = ['SUPERADMIN', 'ADMIN', 'PIMPINAN', 'OPERATOR', 'PEGAWAI'] as const;
type SbmRole = (typeof ALLOWED_ROLES)[number];

interface CreateUserBody {
  action: 'create';
  email: string;
  password: string;
  full_name: string;
  nip?: string | null;
  role: SbmRole;
}

interface ToggleActiveBody {
  action: 'toggle_active';
  user_id: string;
  is_active: boolean;
}

interface UpdateRoleBody {
  action: 'update_role';
  user_id: string;
  role: SbmRole;
  full_name?: string;
  nip?: string | null;
}

interface ResetPasswordBody {
  action: 'reset_password';
  user_id: string;
  new_password: string;
}

type AdminRequestBody = CreateUserBody | ToggleActiveBody | UpdateRoleBody | ResetPasswordBody;

function getSupabaseEnv() {
  const url = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
  const publishableKey = (
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();
  const serviceKey = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim();
  return { url, publishableKey, serviceKey };
}

function getBearerToken(request: Request): string {
  const authHeader = request.headers.get('authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  return match ? match[1].trim() : '';
}

async function authenticateSuperadmin(request: Request) {
  const { url, publishableKey, serviceKey } = getSupabaseEnv();
  if (!url || !publishableKey) {
    return {
      ok: false as const,
      response: Response.json(
        { error: 'Konfigurasi Supabase belum lengkap di server.' },
        { status: 503 },
      ),
    };
  }

  const token = getBearerToken(request);
  if (!token) {
    return {
      ok: false as const,
      response: Response.json(
        { error: 'Autentikasi diperlukan (Bearer token tidak ditemukan).' },
        { status: 401 },
      ),
    };
  }

  const callerClient = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const {
    data: { user },
    error: userErr,
  } = await callerClient.auth.getUser(token);

  if (userErr || !user) {
    return {
      ok: false as const,
      response: Response.json(
        { error: 'Sesi login tidak valid atau telah berakhir. Silakan masuk ulang.' },
        { status: 401 },
      ),
    };
  }

  const { data: membership, error: memberErr } = await callerClient
    .from('sbm_memberships')
    .select('user_id, role, is_active')
    .eq('user_id', user.id)
    .maybeSingle();

  if (memberErr || !membership || membership.role !== 'SUPERADMIN' || !membership.is_active) {
    return {
      ok: false as const,
      response: Response.json(
        { error: 'Akses ditolak: Hanya Superadmin aktif yang dapat mengelola akun pengguna.' },
        { status: 403 },
      ),
    };
  }

  const adminClient = serviceKey
    ? createClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

  return {
    ok: true as const,
    url,
    publishableKey,
    caller: user,
    callerClient,
    adminClient,
  };
}

export async function GET(request: Request): Promise<Response> {
  try {
    const auth = await authenticateSuperadmin(request);
    if (!auth.ok) return auth.response;

    const { data, error } = await auth.callerClient
      .from('sbm_memberships')
      .select('user_id, email, full_name, nip, role, is_active, created_at, updated_at')
      .order('created_at', { ascending: true });

    if (error) {
      return Response.json(
        { error: `Gagal memuat daftar akun: ${error.message}` },
        { status: 500 },
      );
    }

    return Response.json({
      users: data ?? [],
      hasAdminKey: Boolean(auth.adminClient),
    });
  } catch (err: unknown) {
    console.error('[api/admin-users][GET] Error:', err);
    return Response.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat daftar akun.' },
      { status: 500 },
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const auth = await authenticateSuperadmin(request);
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as AdminRequestBody | null;
    if (!body || typeof body.action !== 'string') {
      return Response.json({ error: 'Payload aksi kelola akun tidak valid.' }, { status: 400 });
    }

    // 1. DAFTARKAN AKUN BARU OLEH SUPERADMIN
    if (body.action === 'create') {
      const cleanEmail = String(body.email ?? '')
        .trim()
        .toLowerCase();
      const password = String(body.password ?? '');
      const fullName = String(body.full_name ?? '').trim();
      const nip = body.nip ? String(body.nip).trim() : null;
      const role = ALLOWED_ROLES.includes(body.role) ? body.role : 'OPERATOR';

      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return Response.json({ error: 'Format email tidak valid.' }, { status: 400 });
      }
      if (!fullName) {
        return Response.json({ error: 'Nama lengkap ASN wajib diisi.' }, { status: 400 });
      }
      if (password.length < 6) {
        return Response.json({ error: 'Kata sandi minimal 6 karakter.' }, { status: 400 });
      }

      let targetUserId: string | null = null;
      let needsEmailConfirm = false;

      if (auth.adminClient) {
        // Jalur utama dengan Service/Secret Key: buat akun langsung terkonfirmasi tanpa perlu klik email
        const { data: created, error: createErr } = await auth.adminClient.auth.admin.createUser({
          email: cleanEmail,
          password,
          email_confirm: true,
          user_metadata: { full_name: fullName, nip: nip ?? undefined },
        });

        if (createErr) {
          // Jika email sudah ada di auth.users (mis. akun eksisting), cari user_id untuk didaftarkan ke SI-BENANG MERAH
          if (/already|registered|exists/i.test(createErr.message)) {
            const { data: listData, error: listErr } = await auth.adminClient.auth.admin.listUsers({
              page: 1,
              perPage: 1000,
            });
            if (listErr) {
              return Response.json(
                { error: `Email sudah terdaftar namun gagal diverifikasi: ${listErr.message}` },
                { status: 400 },
              );
            }
            const existingUser = listData.users.find(
              (u) => (u.email ?? '').toLowerCase() === cleanEmail,
            );
            if (!existingUser) {
              return Response.json(
                { error: `Email ${cleanEmail} tidak dapat ditemukan di Supabase Auth.` },
                { status: 400 },
              );
            }
            targetUserId = existingUser.id;
          } else {
            return Response.json(
              { error: `Gagal membuat akun di Supabase Auth: ${createErr.message}` },
              { status: 400 },
            );
          }
        } else {
          targetUserId = created.user?.id ?? null;
        }
      } else {
        // Jalur fallback otomatis tanpa Secret Key: signUp via client stateless di sisi server
        // (tidak mengubah sesi Superadmin) lalu daftarkan ke sbm_memberships memakai JWT Superadmin.
        const statelessClient = createClient(auth.url, auth.publishableKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const requestOrigin = (() => {
          try {
            return new URL(request.url).origin;
          } catch {
            return 'https://si-benang-merah-bpsdm-ntt.vercel.app';
          }
        })();
        const { data: signUpData, error: signUpErr } = await statelessClient.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: requestOrigin,
            data: { full_name: fullName, nip: nip ?? undefined },
          },
        });

        if (signUpErr) {
          return Response.json(
            {
              error:
                `Gagal mendaftarkan email baru: ${signUpErr.message}. ` +
                'Jika email sudah pernah terdaftar sebelumnya, tambahkan SUPABASE_SECRET_KEY di Environment Variables Vercel.',
            },
            { status: 400 },
          );
        }

        // Pada Supabase, jika email sudah terdaftar dengan email confirmation ON, identities akan kosong
        if (signUpData.user && Array.isArray(signUpData.user.identities) && signUpData.user.identities.length === 0) {
          return Response.json(
            {
              error:
                `Email ${cleanEmail} sudah terdaftar di Supabase Auth sebelumnya. ` +
                'Untuk mengaitkan akun eksisting tanpa membuat baru, tambahkan SUPABASE_SECRET_KEY di Environment Variables Vercel.',
            },
            { status: 409 },
          );
        }

        targetUserId = signUpData.user?.id ?? null;
        needsEmailConfirm = !signUpData.session;
      }

      if (!targetUserId) {
        return Response.json(
          { error: 'Gagal memperoleh User ID dari Supabase Auth.' },
          { status: 500 },
        );
      }

      const dbClient = auth.adminClient ?? auth.callerClient;
      const { data: membershipRow, error: upsertErr } = await dbClient
        .from('sbm_memberships')
        .upsert(
          {
            user_id: targetUserId,
            email: cleanEmail,
            full_name: fullName,
            nip: nip || null,
            role,
            is_active: true,
            created_by: auth.caller.id,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' },
        )
        .select('user_id, email, full_name, nip, role, is_active, created_at, updated_at')
        .single();

      if (upsertErr) {
        return Response.json(
          { error: `Akun Auth dibuat tetapi gagal mencatat keanggotaan: ${upsertErr.message}` },
          { status: 500 },
        );
      }

      return Response.json({
        user: membershipRow,
        needsEmailConfirm: false,
        message: `Akun ${cleanEmail} berhasil didaftarkan, terkonfirmasi otomatis, dan langsung aktif untuk login SI-BENANG MERAH.`,
      });
    }

    // 2. HENTIKAN / AKTIFKAN KEMBALI PENGGUNAAN AKUN
    if (body.action === 'toggle_active') {
      const targetUserId = String(body.user_id ?? '').trim();
      const nextActive = Boolean(body.is_active);
      if (!targetUserId) {
        return Response.json({ error: 'user_id wajib diisi.' }, { status: 400 });
      }
      if (targetUserId === auth.caller.id && !nextActive) {
        return Response.json(
          { error: 'Superadmin tidak dapat menghentikan akun dirinya sendiri.' },
          { status: 400 },
        );
      }

      const { data: updated, error: updErr } = await auth.callerClient
        .from('sbm_memberships')
        .update({ is_active: nextActive, updated_at: new Date().toISOString() })
        .eq('user_id', targetUserId)
        .select('user_id, email, full_name, nip, role, is_active, created_at, updated_at')
        .single();

      if (updErr) {
        return Response.json(
          { error: `Gagal mengubah status akun: ${updErr.message}` },
          { status: 500 },
        );
      }

      return Response.json({
        user: updated,
        message: nextActive
          ? `Akses akun ${updated.email} berhasil diaktifkan kembali.`
          : `Penggunaan akun ${updated.email} berhasil dihentikan. Seluruh akses data SI-BENANG MERAH langsung diblokir.`,
      });
    }

    // 3. UBAH PERAN / PROFIL AKUN
    if (body.action === 'update_role') {
      const targetUserId = String(body.user_id ?? '').trim();
      const role = ALLOWED_ROLES.includes(body.role) ? body.role : null;
      if (!targetUserId || !role) {
        return Response.json({ error: 'user_id dan role valid wajib diisi.' }, { status: 400 });
      }
      if (targetUserId === auth.caller.id && role !== 'SUPERADMIN') {
        return Response.json(
          { error: 'Superadmin tidak dapat menurunkan peran akun dirinya sendiri.' },
          { status: 400 },
        );
      }

      const patch: Record<string, unknown> = {
        role,
        updated_at: new Date().toISOString(),
      };
      if (typeof body.full_name === 'string' && body.full_name.trim() !== '') {
        patch.full_name = body.full_name.trim();
      }
      if (body.nip !== undefined) {
        patch.nip = body.nip ? String(body.nip).trim() : null;
      }

      const { data: updated, error: updErr } = await auth.callerClient
        .from('sbm_memberships')
        .update(patch)
        .eq('user_id', targetUserId)
        .select('user_id, email, full_name, nip, role, is_active, created_at, updated_at')
        .single();

      if (updErr) {
        return Response.json(
          { error: `Gagal memperbarui peran akun: ${updErr.message}` },
          { status: 500 },
        );
      }

      return Response.json({
        user: updated,
        message: `Peran akun ${updated.email} berhasil diperbarui menjadi ${updated.role}.`,
      });
    }

    // 4. RESET KATA SANDI AKUN (butuh SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY)
    if (body.action === 'reset_password') {
      if (!auth.adminClient) {
        return Response.json(
          {
            error:
              'Fitur reset kata sandi langsung membutuhkan SUPABASE_SECRET_KEY (atau SUPABASE_SERVICE_ROLE_KEY) pada Environment Variables Vercel.',
          },
          { status: 503 },
        );
      }
      const targetUserId = String(body.user_id ?? '').trim();
      const newPassword = String(body.new_password ?? '');
      if (!targetUserId || newPassword.length < 6) {
        return Response.json(
          { error: 'user_id dan kata sandi baru (minimal 6 karakter) wajib diisi.' },
          { status: 400 },
        );
      }

      const { error: resetErr } = await auth.adminClient.auth.admin.updateUserById(targetUserId, {
        password: newPassword,
      });
      if (resetErr) {
        return Response.json(
          { error: `Gagal mereset kata sandi: ${resetErr.message}` },
          { status: 400 },
        );
      }

      return Response.json({
        ok: true,
        message: 'Kata sandi akun berhasil diperbarui oleh Superadmin.',
      });
    }

    return Response.json({ error: 'Aksi tidak dikenal.' }, { status: 400 });
  } catch (err: unknown) {
    console.error('[api/admin-users][POST] Error:', err);
    return Response.json(
      { error: err instanceof Error ? err.message : 'Terjadi kesalahan saat mengelola akun.' },
      { status: 500 },
    );
  }
}
