import type { Profile, ProfilePatch } from '@competencyprep/contracts';

export type Identity = {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string;
  authTime: number;
  capabilities: string[];
};
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export interface IdentityProvider {
  verify(token: string): Promise<Identity>;
  revoke(uid: string): Promise<void>;
}
export interface ProfileRepository {
  get(identity: Identity): Promise<Profile>;
  update(identity: Identity, patch: ProfilePatch): Promise<Profile>;
  consume(uid: string, limit: number): Promise<boolean>;
  audit(uid: string, action: string, requestId: string): Promise<void>;
}
