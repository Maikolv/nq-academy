// Generado por scripts/build.mjs desde src/sync.js: dirección del perfil, clave publicable y llamada. No editar aquí.
const SYNC_URL = "https://lndfsdcndjfyywchiztw.supabase.co/rest/v1/rpc/", SYNC_KEY = "sb_publishable_wu0aPJTifFEasfK1E7AZyw_CzDw9Kxj";
const SYNC_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin I, O, 0 ni 1, que se confunden al copiarlo a mano
function syncNewCode(bytes) { return [...bytes].slice(0, 16).map(b => SYNC_ABC[b % 32]).join(""); }
function syncParse(t) { const c = String(t || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return /^[A-Z2-9]{16}$/.test(c) ? c : ""; }
const syncShow = c => c.replace(/(.{4})(?=.)/g, "$1-");

const syncCall = (fn, body) => fetch(SYNC_URL + fn, { method: "POST", headers: { "content-type": "application/json", apikey: SYNC_KEY }, body: JSON.stringify(body) }).then(r => { if (!r.ok) throw new Error("servidor " + r.status); return r.json(); });
// Hasta aquí lo comparte la extensión (scripts/build.mjs lo copia a extension/sync-base.js).
