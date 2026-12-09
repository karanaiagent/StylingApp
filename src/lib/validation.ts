export type PasswordRulesResult = {
  min8: boolean;
  upper: boolean;
  number: boolean;
  special: boolean;
};

export function getPasswordRules(password: string): PasswordRulesResult {
  return {
    min8: password.length >= 8,
    upper: /[A-Z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
}

export function isPasswordValid(password: string): boolean {
  const rules = getPasswordRules(password);
  return rules.min8 && rules.upper && rules.number && rules.special;
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email address is required';
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  if (!ok) return 'Enter a valid email address';
  return null;
}

export function validateFullName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Full name is required';
  if (trimmed.length < 2) return 'Name must be at least 2 characters';
  if (trimmed.length > 50) return 'Name must be 50 characters or fewer';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Password is required';
  if (!isPasswordValid(password)) return 'Password does not meet all requirements';
  return null;
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0] ?? ''}***@${domain}`;
  return `${local.slice(0, 2)}***@${domain}`;
}
