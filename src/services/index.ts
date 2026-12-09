import { LocalNameRepository } from './nameRepository';

/**
 * Service registry. Replace implementations here when moving to Supabase.
 * Keeping construction in one place makes mocks easy to swap in tests.
 */
export const nameRepository = new LocalNameRepository();
