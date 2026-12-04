import met from './museums/met.js';
import cleveland from './museums/cleveland.js';
import smk from './museums/smk.js';
import rijks from './museums/rijks.js';
import japan from './museums/japan.js';
import nga from './museums/nga.js';
import mia from './museums/mia.js';

export const SEARCH_CATALOG = {
  met: met.searchCatalog,
  cleveland: cleveland.searchCatalog,
  nga: nga.searchCatalog,
  mia: mia.searchCatalog,
  smk: smk.searchCatalog,
  rijks: rijks.searchCatalog,
  japan: japan.searchCatalog,
};
