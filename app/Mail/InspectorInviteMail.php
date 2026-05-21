<?php

namespace App\Mail;

use App\Models\User;
use App\Models\InspectorInvite;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class InspectorInviteMail extends Mailable
{
    use Queueable, SerializesModels;

    public User $user;
    public InspectorInvite $invite;

    /**
     * Create a new message instance.
     */
    public function __construct(User $user, InspectorInvite $invite)
    {
        $this->user   = $user;
        $this->invite = $invite;
    }

    /**
     * Build the message.
     */
    public function build()
    {
        // URL halaman aktivasi / set password pertama kali
        $activationUrl = url(
            route('invite.show', ['token' => $this->invite->token], false)
        );

        // Tentukan label role untuk ditampilkan di email
        $role = (string) ($this->user->role ?? '');
        $roleLabel = match ($role) {
            User::ROLE_SUPERADMIN => 'Superadmin',
            User::ROLE_ADMIN      => 'Admin',
            User::ROLE_INSPECTOR  => 'Inspector',
            default               => 'User',
        };

        return $this->subject('Jejak Pohon — Undangan ' . $roleLabel)
            ->view('emails.user_invite')
            ->with([
                'userName'      => $this->user->name,
                'activationUrl' => $activationUrl,
                'otpCode'       => $this->invite->otp_code,
                'expiresAt'     => $this->invite->expires_at,
                'roleLabel'     => $roleLabel,
            ]);
    }
}
