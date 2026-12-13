import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TokenService } from '@nestjs/authentication';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { CodeChallengeMethod, OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { GoogleIdentitiesRepository } from './google-identities.repository.js';

export const GOOGLE_OAUTH_COOKIE = 'adt_google_oauth';
export const GOOGLE_OAUTH_TTL_MS = 10 * 60 * 1000;
const transactionSchema = z.object({
  state: z.string().min(1),
  verifier: z.string().min(43).max(128),
  nonce: z.string().min(1),
  expiresAt: z.number(),
});

@Injectable()
export class GoogleAuthService {
  constructor(
    private readonly config: ConfigService,
    private readonly identities: GoogleIdentitiesRepository,
    private readonly tokens: TokenService,
  ) {}

  start() {
    const transaction = {
      state: randomBytes(32).toString('base64url'),
      verifier: randomBytes(32).toString('base64url'),
      nonce: randomBytes(32).toString('base64url'),
      expiresAt: Date.now() + GOOGLE_OAUTH_TTL_MS,
    };
    const payload = Buffer.from(JSON.stringify(transaction)).toString('base64url');
    const cookie = `${payload}.${this.sign(payload).toString('base64url')}`;
    const url = this.client().generateAuthUrl({
      scope: ['openid', 'email', 'profile'],
      response_type: 'code',
      access_type: 'online',
      prompt: 'select_account',
      state: transaction.state,
      nonce: transaction.nonce,
      code_challenge: createHash('sha256').update(transaction.verifier).digest('base64url'),
      code_challenge_method: CodeChallengeMethod.S256,
    });
    return { url, cookie };
  }

  async finish(query: Record<string, unknown>, cookieHeader?: string) {
    const transaction = this.readTransaction(cookieHeader);
    if (typeof query.state !== 'string' || query.state !== transaction.state) {
      throw new UnauthorizedException('Invalid Google OAuth state');
    }
    if (query.error || typeof query.code !== 'string' || !query.code || query.code.length > 4096) {
      throw new UnauthorizedException('Google sign-in was refused');
    }
    const client = this.client();
    const { tokens } = await client.getToken({
      code: query.code,
      codeVerifier: transaction.verifier,
      redirect_uri: this.config.getOrThrow<string>('GOOGLE_CALLBACK_URL'),
    });
    if (!tokens.id_token) throw new UnauthorizedException('Missing Google ID token');
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: this.config.getOrThrow<string>('GOOGLE_CLIENT_ID'),
    });
    const profile = ticket.getPayload();
    if (!profile || profile.nonce !== transaction.nonce || !profile.sub ||
      profile.email_verified !== true || !profile.email || !z.email().safeParse(profile.email).success) {
      throw new UnauthorizedException('Invalid Google identity');
    }
    const email = profile.email.trim().toLowerCase();
    const userId = await this.identities.resolveUser({
      subject: profile.sub,
      email,
      displayName: profile.name?.trim().slice(0, 100) || email.split('@')[0],
    });
    return this.tokens.issue(userId, { method: 'google' });
  }

  private client() {
    return new OAuth2Client({
      clientId: this.config.getOrThrow<string>('GOOGLE_CLIENT_ID'),
      clientSecret: this.config.getOrThrow<string>('GOOGLE_CLIENT_SECRET'),
      redirectUri: this.config.getOrThrow<string>('GOOGLE_CALLBACK_URL'),
    });
  }

  private sign(payload: string) {
    return createHmac('sha256', this.config.getOrThrow<string>('JWT_SECRET'))
      .update(`google-oauth:${payload}`).digest();
  }

  private readTransaction(header?: string) {
    try {
      const encoded = header?.split(';').map((part) => part.trim())
        .find((part) => part.startsWith(`${GOOGLE_OAUTH_COOKIE}=`))
        ?.slice(GOOGLE_OAUTH_COOKIE.length + 1);
      if (!encoded || encoded.length > 2048) throw new Error('Missing transaction');
      const [payload, signature, extra] = decodeURIComponent(encoded).split('.');
      if (!payload || !signature || extra !== undefined) throw new Error('Malformed transaction');
      const supplied = Buffer.from(signature, 'base64url');
      const expected = this.sign(payload);
      if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
        throw new Error('Invalid transaction signature');
      }
      const transaction = transactionSchema.parse(JSON.parse(Buffer.from(payload, 'base64url').toString()));
      if (transaction.expiresAt <= Date.now()) throw new Error('Expired transaction');
      return transaction;
    } catch {
      throw new UnauthorizedException('Invalid or expired Google login transaction');
    }
  }
}
