@php
  /** @var string $userName */
  /** @var string $activationUrl */
  /** @var string $otpCode */
  /** @var \Illuminate\Support\Carbon|\Carbon\Carbon|null $expiresAt */
  /** @var string|null $roleLabel */
  $expiredText = $expiresAt
      ? $expiresAt->timezone('Asia/Jakarta')->translatedFormat('d F Y H:i') . ' WIB'
      : '-';

  $roleLabel = $roleLabel ?? 'User';
@endphp

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Jejak Pohon — Undangan {{ $roleLabel }}</title>
</head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 0;">
    <tr>
        <td align="center">
            <table width="600" cellpadding="0" cellspacing="0"
                   style="background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
                <tr>
                    <td style="background:#059669;padding:16px 24px;color:#ffffff;font-weight:600;font-size:16px;">
                        Jejak Pohon — Undangan {{ $roleLabel }}
                    </td>
                </tr>

                <tr>
                    <td style="padding:24px 24px 8px 24px;font-size:14px;color:#111827;">
                        <p style="margin:0 0 12px 0;">Halo {{ $userName }},</p>

                        <p style="margin:0 0 12px 0;">
                            Anda diundang sebagai <strong>{{ $roleLabel }}</strong> pada sistem <strong>Jejak Pohon</strong>.
                        </p>

                        <p style="margin:0 0 12px 0;">
                            Untuk mengaktifkan akun dan membuat password, silakan:
                        </p>

                        <ol style="margin:0 0 16px 20px;padding:0;font-size:14px;color:#111827;">
                            <li>Klik tombol berikut untuk membuka halaman aktivasi akun.</li>
                            <li>Masukkan kode OTP dan buat password baru Anda.</li>
                        </ol>

                        <p style="text-align:center;margin:24px 0 8px 0;">
                            <a href="{{ $activationUrl }}" class="btn" target="_blank" rel="noopener"
                               style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;
                                      padding:10px 24px;border-radius:999px;font-weight:600;font-size:14px;">
                                Aktivasi Akun {{ $roleLabel }}
                            </a>
                        </p>

                        <p class="muted" style="text-align:center;font-size:11px;color:#6b7280;margin:0 0 20px 0;">
                            Jika tombol di atas tidak bisa diklik, salin &amp; tempel URL ini di browser Anda:<br>
                            <span style="word-break:break-all;color:#4b5563;">
                                {{ $activationUrl }}
                            </span>
                        </p>

                        <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;">

                        <p style="margin:0 0 8px 0;font-size:14px;color:#111827;">
                            <strong>Kode OTP Anda:</strong>
                        </p>

                        <div style="text-align:center;margin:8px 0 4px 0;">
                            <span style="
                                display:inline-block;
                                padding:10px 24px;
                                border-radius:8px;
                                border:1px dashed #d1d5db;
                                background:#f9fafb;
                                font-size:18px;
                                letter-spacing:4px;
                                font-weight:600;
                                color:#111827;
                            ">
                                {{ $otpCode }}
                            </span>
                        </div>

                        <p style="margin:4px 0 16px 0;font-size:11px;color:#6b7280;text-align:center;">
                            Kode ini bersifat rahasia. Jangan dibagikan ke siapa pun.
                        </p>

                        <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;">

                        <p style="margin:0 0 8px 0;font-size:13px;color:#111827;">
                            Undangan ini akan kedaluwarsa pada:
                        </p>
                        <p style="margin:0 0 16px 0;font-size:13px;color:#111827;font-weight:600;">
                            {{ $expiredText }}
                            <span style="font-weight:400;">(atau sesuai pengaturan yang berlaku di sistem).</span>
                        </p>

                        <p style="margin:0 0 4px 0;font-size:13px;color:#4b5563;">
                            Jika Anda merasa tidak pernah meminta atau mengharapkan undangan ini, Anda dapat mengabaikan email ini.
                        </p>

                        <p style="margin:16px 0 0 0;font-size:13px;color:#111827;">
                            Terima kasih,<br>
                            <strong>Tim Jejak Pohon</strong>
                        </p>
                    </td>
                </tr>

                <tr>
                    <td style="background:#f9fafb;padding:12px 24px;text-align:center;font-size:11px;color:#6b7280;">
                        Email ini dikirim otomatis oleh sistem Jejak Pohon. Mohon tidak membalas email ini.
                    </td>
                </tr>
            </table>
        </td>
    </tr>
</table>
</body>
</html>
