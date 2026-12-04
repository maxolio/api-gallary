import met from './museums/met.js';
import cleveland from './museums/cleveland.js';
import smk from './museums/smk.js';

export const SEARCH_CATALOG = {
  met: met.searchCatalog,
  cleveland: cleveland.searchCatalog,
  smk: smk.searchCatalog,
};
