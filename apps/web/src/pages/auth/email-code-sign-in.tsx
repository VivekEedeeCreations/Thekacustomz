import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { supabase } from '@/lib/supabase';

/** Supabase lets a user request a new code at most once a minute. */
const RESEND_COOLDOWN_SECONDS = 60;

const emailSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});
type EmailValues = z.infer<typeof emailSchema>;

// Supabase's email OTP length is configurable (6 by default, up to 10).
const codeSchema = z.object({
  code: z.string().regex(/^\d{6,10}$/, 'Enter the code from the email'),
});
type CodeValues = z.infer<typeof codeSchema>;

/**
 * Passwordless sign-in: request a one-time code by email, then enter it.
 * Only existing accounts can sign in this way (`shouldCreateUser: false`);
 * new users still go through the sign-up page.
 */
export function EmailCodeSignIn({
  initialEmail = '',
  onSignedIn,
}: {
  initialEmail?: string;
  onSignedIn: () => void;
}) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const emailForm = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: initialEmail },
  });
  const codeForm = useForm<CodeValues>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: '' },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function sendCode(email: string) {
    setIsSending(true);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      // If the email template still has a magic link, send it back to this
      // site rather than the project's Site URL.
      options: { shouldCreateUser: false, emailRedirectTo: window.location.origin },
    });
    setIsSending(false);

    // An email with no account comes back as otp_disabled / signup_disabled.
    // Carry on as if a code was sent, so the form doesn't reveal which emails
    // have accounts.
    if (error && error.code !== 'otp_disabled' && error.code !== 'signup_disabled') {
      const description =
        error.code === 'over_email_send_rate_limit' || error.code === 'over_request_rate_limit'
          ? 'Too many codes requested. Wait a minute and try again.'
          : error.message;
      toast.error('Could not send the code', { description });
      return false;
    }

    setSentTo(email);
    setCooldown(RESEND_COOLDOWN_SECONDS);
    codeForm.reset({ code: '' });
    return true;
  }

  const onSendCode = emailForm.handleSubmit(async ({ email }) => {
    await sendCode(email.trim().toLowerCase());
  });

  const onResend = async () => {
    if (!sentTo) return;
    if (await sendCode(sentTo)) {
      toast.success('New code sent', { description: `Check ${sentTo}.` });
    }
  };

  const onVerify = codeForm.handleSubmit(async ({ code }) => {
    if (!sentTo) return;
    setIsVerifying(true);
    const { error } = await supabase.auth.verifyOtp({ email: sentTo, token: code, type: 'email' });
    setIsVerifying(false);

    if (error) {
      codeForm.setError('code', {
        message:
          error.code === 'otp_expired'
            ? 'This code is wrong or has expired. Check the latest email, or send a new code.'
            : error.message,
      });
      return;
    }

    onSignedIn();
  });

  if (!sentTo) {
    return (
      <Form {...emailForm}>
        <form onSubmit={onSendCode} className="space-y-4">
          <FormField
            control={emailForm.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="w-full" disabled={isSending}>
            {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Email me a sign-in code
          </Button>
        </form>
      </Form>
    );
  }

  return (
    <Form {...codeForm}>
      <form onSubmit={onVerify} className="space-y-4">
        <p className="text-sm text-muted-foreground">
          If an account exists for <span className="font-medium text-foreground">{sentTo}</span>,
          we&apos;ve emailed it a sign-in code.
        </p>
        <FormField
          control={codeForm.control}
          name="code"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Sign-in code</FormLabel>
              <FormControl>
                <Input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={10}
                  placeholder="123456"
                  autoFocus
                  className="tracking-[0.3em]"
                  {...field}
                  onChange={(event) => field.onChange(event.target.value.replace(/\D/g, ''))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={isVerifying}>
          {isVerifying ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Sign in
        </Button>
        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            className="text-muted-foreground underline-offset-4 hover:underline"
            onClick={() => setSentTo(null)}
          >
            Use a different email
          </button>
          <button
            type="button"
            className="font-medium text-primary underline-offset-4 hover:underline disabled:pointer-events-none disabled:text-muted-foreground"
            disabled={cooldown > 0 || isSending}
            onClick={onResend}
          >
            {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
          </button>
        </div>
      </form>
    </Form>
  );
}
