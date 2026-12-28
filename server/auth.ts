import { getUser } from '@netlify/identity';

/**
 * Coaches are the people who were invited through Netlify Identity (or given the
 * "coach" role). Someone who signed themselves up has neither, so can't post.
 */
export async function isCoach(): Promise<boolean> {
  const user = await getUser();
  return Boolean(user && (user.invitedAt || user.roles?.includes('coach')));
}

/** Returns an error response when the request may not change team data. */
export async function refuseUnlessCoach(req: Request): Promise<Response | null> {
  // The session is a cookie, so refuse writes sent from other websites.
  const origin = req.headers.get('origin');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== new URL(req.url).host) {
    return Response.json({ error: 'Request refused.' }, { status: 403 });
  }
  if (!(await isCoach())) {
    return Response.json({ error: 'Sign in as a coach to do this.' }, { status: 401 });
  }
  return null;
}
