// Site-wide settings editable in /admin/settings (server only). Defaults are the values
// the site shipped with; anything saved in DATA_DIR/settings.json overrides them.
import {cache} from 'react';
import {readJson,writeJson} from './store';
import {mergeSettings,type Settings} from './settings-shared';
export * from './settings-shared';
export const getSettings=cache(async()=>mergeSettings(await readJson<Partial<Settings>>('settings.json',{})));
export async function saveSettings(s:Settings){await writeJson('settings.json',s)}
