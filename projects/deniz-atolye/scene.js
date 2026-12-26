// Gündüz anlatır, usta düzeneği çalıştırır. Aynı veriyi JSON olarak da kullanabilirsin.
import { runStudioProject } from './lib/engine/cinema/StudioProjectPlayer.js';
import { realisticStory } from './lib/engine/realisticStory.js';
import { CAPTIONS, VOICE_DURATION } from './captions.js';

await runStudioProject(realisticStory(VOICE_DURATION), { captions: CAPTIONS });
