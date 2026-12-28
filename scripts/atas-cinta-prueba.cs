using System; using NqAcademy;
public static class S { public static string Probar() {
  var c = new Cinta(); var t = new DateTime(2026, 12, 28, 15, 0, 0, DateTimeKind.Utc); Action<bool, string> ok = (b, m) => { if (!b) throw new Exception(m); };
  ok(c.Veces(t) == -1, "vacía"); for (int i = 0; i < 300; i++) c.Poner(t.AddSeconds(i), t.AddSeconds(i), 100, 2, i % 2 == 0, 10); var f = t.AddSeconds(299); ok(Math.Abs(c.Veces(f) - 1) < .05m, "normal " + c.Veces(f)); ok(c.Grandes(f, 15).Count == 0, "sin grandes");
  for (int i = 0; i < 3; i++) c.Poner(f.AddSeconds(1).AddMilliseconds(i * 40), f, 101, 4, true, 10); c.Poner(f.AddSeconds(1), f, 101, 30, false, 10); var g = c.Grandes(f.AddSeconds(2), 15); ok(g.Count == 2 && g[0].Tamano == 30 && !g[0].Compra && g[1].Tamano == 12 && g[1].Compra, "suma partidas y separa lados " + g.Count);
  ok(c.Veces(f.AddSeconds(1)) >= 1.8m && Cinta.Ritmo(c.Veces(f.AddSeconds(1))) != "NORMAL", "acelera " + c.Veces(f.AddSeconds(1))); ok(c.Grandes(f.AddMinutes(20), 15).Count == 0, "caducan"); ok(Cinta.Ritmo(.2m) == "MUY LENTA", "lenta"); c.Vaciar(); ok(c.Veces(f) == -1, "vaciar"); return "BIEN"; } }
