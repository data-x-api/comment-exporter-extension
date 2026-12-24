// The table of the endpoints this extension calls (entries.ts), for its build and its tests.
import type { CatalogOf } from "../src/catalog.js";
import { capabilitiesOf } from "../src/platforms.js";
import { entriesOf } from "./entries.js";

export const extensionCatalog = (): CatalogOf => entriesOf(capabilitiesOf());
