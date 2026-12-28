import { admin, getIdentityConfig, type User } from '@netlify/identity';

/**
 * Looks up the account behind this request's sign-in cookie.
 *
 * The library's own getUser() can't be used here. On deployed functions it asks for the
 * user with the site's admin token instead of the visitor's, which fails, and it then
 * falls back to basic details that never say whether the person was invited.
 */
async function findAccount(req: Request): Promise<Pick<User, 'invitedAt' | 'roles'> | null> {
  const token = req.headers.get('cookie')?.match(/(?:^|;\s*)nf_jwt=([^;]+)/)?.[1];
  const identity = getIdentityConfig();
  if (!token || !identity) return null;

  // Identity checks the token itself, so a forged or expired one is refused here.
  const res = await fetch(`${identity.url}/user`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) {
    if (res.status !== 401) console.error(`Coach check: Identity answered ${res.status}`);
    return null;
  }
  const account = await res.json();
  if (account.invited_at) return { invitedAt: account.invited_at, roles: account.app_metadata?.roles };
  // Ask for the full record in case the person's own view of it leaves the invite out.
  return identity.token ? admin.getUser(account.id) : { roles: account.app_metadata?.roles };
}

/**
 * Coaches are the people who were invited through Netlify Identity (or given the
 * "coach" role). Someone who signed themselves up has neither, so can't post.
 */
export async function isCoach(req: Request): Promise<boolean> {
  try {
    const account = await findAccount(req);
    return Boolean(account && (account.invitedAt || account.roles?.includes('coach')));
  } catch (error) {
    // Viewing must keep working when Identity can't be reached.
    console.error('Coach check failed:', error);
    return false;
  }
}

/** Returns an error response when the request may not change team data. */
export async function refuseUnlessCoach(req: Request): Promise<Response | null> {
  // The session is a cookie, so refuse writes sent from other websites.
  const origin = req.headers.get('origin');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== new URL(req.url).host) {
    return Response.json({ error: 'Request refused.' }, { status: 403 });
  }
  if (!(await isCoach(req))) {
    return Response.json({ error: 'Sign in as a coach to do this.' }, { status: 401 });
  }
  return null;
}
