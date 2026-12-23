import { useState, type ReactNode } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, type Location } from 'react-router-dom';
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
import { AuthLayout } from '@/pages/auth/auth-layout';
import { EmailCodeSignIn } from '@/pages/auth/email-code-sign-in';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [useEmailCode, setUseEmailCode] = useState(false);
  const [codeEmail, setCodeEmail] = useState('');
  const [forgotPassword, setForgotPassword] = useState(false);

  const goToApp = () => {
    const redirectTo = (location.state as { from?: Location } | null)?.from?.pathname ?? '/';
    navigate(redirectTo, { replace: true });
  };

  // "Forgot password?" signs the user in with an email code instead; they can
  // then set a new password from the account menu.
  const switchToEmailCode = (email: string, forgot: boolean) => {
    setCodeEmail(email);
    setForgotPassword(forgot);
    setUseEmailCode(true);
  };

  const onCodeSignedIn = () => {
    if (forgotPassword) {
      toast.success('Signed in', {
        description: 'To set a new password, open your account menu (top right) → Change password.',
        duration: 10000,
      });
    }
    goToApp();
  };

  return (
    <AuthLayout
      title="Sign in"
      description="Sign in with your work email to continue."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link
            to="/signup"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Create one
          </Link>
        </>
      }
    >
      {useEmailCode ? (
        <div className="space-y-4">
          <EmailCodeSignIn initialEmail={codeEmail} onSignedIn={onCodeSignedIn} />
          <SwitchLink onClick={() => setUseEmailCode(false)}>
            Sign in with password instead
          </SwitchLink>
        </div>
      ) : (
        <PasswordSignIn onSignedIn={goToApp} onUseEmailCode={switchToEmailCode} />
      )}
    </AuthLayout>
  );
}

function SwitchLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      className="block w-full text-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function PasswordSignIn({
  onSignedIn,
  onUseEmailCode,
}: {
  onSignedIn: () => void;
  onUseEmailCode: (email: string, forgotPassword: boolean) => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setIsSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword(values);
    setIsSubmitting(false);

    if (error) {
      toast.error('Sign in failed', {
        description:
          error.code === 'invalid_credentials'
            ? 'Wrong email or password. Forgot your password? Sign in with an email code instead.'
            : error.message,
      });
      return;
    }

    onSignedIn();
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" autoComplete="email" placeholder="you@company.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-center justify-between">
                <FormLabel>Password</FormLabel>
                <button
                  type="button"
                  className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                  onClick={() => onUseEmailCode(form.getValues('email').trim(), true)}
                >
                  Forgot password?
                </button>
              </div>
              <FormControl>
                <Input type="password" autoComplete="current-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Sign in
        </Button>
        <SwitchLink onClick={() => onUseEmailCode(form.getValues('email').trim(), false)}>
          Sign in with an email code instead
        </SwitchLink>
      </form>
    </Form>
  );
}
