/**
 * Developer-Safe UI Version Registry
 *
 * UI_VERSION_1 — Preserved stable UI (Active)
 * UI_VERSION_2 — Experimental jewel-party UI
 *
 * To switch UI versions without changing any game logic,
 * update ACTIVE_UI_VERSION below.
 */
export type UIVersion = 'UI_VERSION_1' | 'UI_VERSION_2';

export const ACTIVE_UI_VERSION: UIVersion = 'UI_VERSION_1';
