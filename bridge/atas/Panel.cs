// Módulo personalizado de ATAS X: lo que los gráficos no dicen. No tiene acceso a cuentas ni a órdenes.
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Linq;
using ATAS.Indicators;
using ATAS.Indicators.Modules;
using OFT.Rendering.Context;
using OFT.Rendering.Tools;

namespace NqAcademy
{
    // Lo que «NQA · Zonas» ya calculó, para no calcularlo dos veces.
    public static class Compartido
    {
        static readonly object candado = new object(); static readonly Dictionary<string, List<Nivel>> niveles = new Dictionary<string, List<Nivel>>(); static readonly Dictionary<string, DateTime> puestos = new Dictionary<string, DateTime>(); static readonly Dictionary<string, string> claves = new Dictionary<string, string>();
        public static volatile string UltimoAviso = "";
        public static void Poner(string raiz, List<Nivel> n) { if (raiz != null) lock (candado) { List<Nivel> a; string k; DateTime ya = DateTime.UtcNow; string clave = Niveles.Clave(ya); niveles.TryGetValue(raiz, out a); claves.TryGetValue(raiz, out k); if (Niveles.Reemplaza(a, k, n, clave)) { niveles[raiz] = n; puestos[raiz] = ya; claves[raiz] = clave; } } }
        public static int Viejo(string raiz, DateTime utc) { DateTime p; if (raiz == null) return 0; lock (candado) return puestos.TryGetValue(raiz, out p) ? Niveles.Viejo(p, utc) : 0; }
        static long Ms(DateTime t) { return (long)(t - new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc)).TotalMilliseconds; }
        // Los niveles salen del historial de ATAS: completos aunque el equipo estuviera apagado. Los leen el tablero y los análisis.
        public static string Json(DateTime utc)
        {
            var s = new List<string>(); var p = new List<string>(); lock (candado) { foreach (var r in puestos) p.Add("\"" + r.Key + "\":" + Ms(r.Value)); foreach (var r in niveles) s.Add("\"" + r.Key + "\":[" + string.Join(",", r.Value.Select(n => "{\"nombre\":\"" + n.Nombre + "\",\"precio\":" + n.Precio.ToString(CultureInfo.InvariantCulture) + ",\"parcial\":" + (n.Parcial ? "true" : "false") + "}")) + "]"); }
            return "{\"t\":" + Ms(utc) + ",\"renovado\":{" + string.Join(",", p) + "},\"niveles\":{" + string.Join(",", s) + "}}";
        }
        public static List<Nivel> Leer(string raiz) { List<Nivel> n = null; if (raiz != null) lock (candado) niveles.TryGetValue(raiz, out n); return n ?? new List<Nivel>(); }
    }

    [PlatformModule("nqacademy.panel"), System.ComponentModel.DisplayName("NQA · Panel de sesión")]
    public class NqaPanel : PlatformModule
    {
        static readonly Color Ambar = Color.FromArgb(255, 158, 27), Verde = Color.FromArgb(38, 166, 154), Rojo = Color.FromArgb(239, 83, 80), Gris = Color.FromArgb(150, 150, 150);
        static readonly CultureInfo Es = new CultureInfo("es-MX");
        readonly RenderFont grande = new RenderFont("IBM Plex Mono", 13), normal = new RenderFont("IBM Plex Mono", 9);
        decimal precio; DateTime dato = DateTime.MinValue, pintado = DateTime.MinValue, guardado = DateTime.MinValue;
        string reglas = "Cada orden la confirmas tú", dias = ""; readonly ReglasOrden orden = new ReglasOrden();

        [Display(Name = "Mis reglas (separadas por |)", Order = 10)] public string Reglas { get { return reglas; } set { reglas = value ?? ""; } }
        [Display(Name = "Días de precaución (p. ej. lunes, viernes)", Order = 20)] public string Dias { get { return dias; } set { dias = value ?? ""; } }
        [Display(Name = "Stop (puntos)", GroupName = "Orden preparada", Order = 30)] public decimal StopPts { get { return orden.StopPts; } set { orden.StopPts = value; } }
        [Display(Name = "Objetivo (veces el stop)", GroupName = "Orden preparada", Order = 31)] public decimal R { get { return orden.R; } set { orden.R = value; } }
        [Display(Name = "Riesgo por operación (USD)", GroupName = "Orden preparada", Order = 32)] public decimal Riesgo { get { return orden.Riesgo; } set { orden.Riesgo = value; } }
        [Display(Name = "Costo por contrato, ida y vuelta (USD)", GroupName = "Orden preparada", Order = 33)] public decimal Costo { get { return orden.Costo; } set { orden.Costo = value; } }
        [Display(Name = "Máximo de contratos", GroupName = "Orden preparada", Order = 34)] public int Max { get { return orden.Max; } set { orden.Max = value; } }
        [Display(Name = "Límite de pérdida del día (USD)", GroupName = "Orden preparada", Order = 35)] public decimal LimiteDia { get { return orden.LimiteDia; } set { orden.LimiteDia = value; } }
        [Display(Name = "Lo que ya perdí hoy (USD)", GroupName = "Orden preparada", Order = 36)] public decimal PerdidaHoy { get { return orden.PerdidaHoy; } set { orden.PerdidaHoy = value; } }

        protected override void OnInstrumentChanged() { precio = 0; dato = DateTime.MinValue; Redraw(); }
        protected override void OnSettingsChanged() { Redraw(); }
        protected override void OnNewTrades(IReadOnlyList<MarketDataArg> t) { if (t.Count == 0) return; precio = t[t.Count - 1].Price; dato = DateTime.UtcNow; }
        protected override void OnTimer() { if (DateTime.UtcNow - pintado > TimeSpan.FromSeconds(1)) { pintado = DateTime.UtcNow; Redraw(); } if (DateTime.UtcNow - guardado > TimeSpan.FromSeconds(20) && DateTime.UtcNow - dato < TimeSpan.FromMinutes(1)) { guardado = DateTime.UtcNow; try { if (Directory.Exists(@"C:\datos-locales")) File.WriteAllText(@"C:\datos-locales\panel.json", Compartido.Json(guardado)); } catch (IOException) { } catch (UnauthorizedAccessException) { } } }

        static string Falta(TimeSpan t) { return t.TotalHours >= 24 ? (int)t.TotalDays + " d " + t.Hours + " h" : t.TotalHours >= 1 ? (int)t.TotalHours + " h " + t.Minutes + " min" : t.Minutes + " min " + t.Seconds + " s"; }
        static string Num(decimal d) { return d.ToString("0.00", CultureInfo.InvariantCulture); }

        protected override void OnRender(RenderContext g, Rectangle r)
        {
            g.FillRectangle(Color.Black, r); DateTime utc = DateTime.UtcNow; int x = 12, y = 10; string raiz = Context.Instrument == null ? null : Envio.Simbolo(Context.Instrument.Instrument);
            Action<string, RenderFont, Color> fila = (t, f, c) => { g.DrawString(t, f, c, x, y); y += g.MeasureString("Ág", f).Height + 3; };
            DateTime dia; int s = Niveles.SesionAbierta(utc, out dia); var prox = Avisos.Momentos(utc).FirstOrDefault();
            fila(s < 0 ? "Mercado sin sesión" : new[] { "Asia", "Londres", "Nueva York" }[s] + " en curso", grande, Ambar);
            if (prox != null) fila(prox.Item1 + " en " + Falta(prox.Item2 - utc), normal, Context.TextColor);
            string hoy = Es.DateTimeFormat.GetDayName(utc.AddHours(-6).DayOfWeek); if (dias.IndexOf(hoy, StringComparison.OrdinalIgnoreCase) >= 0) fila("Precaución: hoy es " + hoy, normal, Rojo);
            y += 6; double edad = (utc - dato).TotalSeconds; bool vivo = edad < 60;
            fila(dato == DateTime.MinValue ? "Sin operaciones desde que se abrió" : (raiz ?? "") + " " + Num(precio) + " · hace " + (int)edad + " s", normal, vivo ? Verde : s < 0 ? Gris : Rojo);
            var n = Compartido.Leer(raiz);
            if (n.Count == 0) fila("Niveles: abre un gráfico con NQA Zonas", normal, Gris);
            else if (dato != DateTime.MinValue)
            {
                int viejo = Compartido.Viejo(raiz, utc); if (viejo > 0) fila("Niveles DESACTUALIZADO (hace " + viejo + " min)", normal, Rojo);
                Nivel a = n.Where(v => v.Precio > precio).OrderBy(v => v.Precio).FirstOrDefault(), b = n.Where(v => v.Precio <= precio).OrderByDescending(v => v.Precio).FirstOrDefault();
                if (a != null) fila("Arriba  " + a.Nombre + " " + Num(a.Precio) + "  a " + Num(a.Precio - precio) + " pts", normal, Context.TextColor);
                if (b != null) fila("Abajo   " + b.Nombre + " " + Num(b.Precio) + "  a " + Num(precio - b.Precio) + " pts", normal, Context.TextColor);
            }
            if (s < 0 || !vivo) fila("Orden: espera precio en vivo", normal, Gris);
            else if (n.Count > 0)
            {
                y += 6; fila("ORDEN PREPARADA · la envías tú", normal, Ambar);
                foreach (bool largo in new[] { true, false })
                {
                    Orden o = Ordenes.Preparar(largo, raiz, precio, n, orden); string lado = largo ? "LARGO" : "CORTO"; Color c = largo ? Verde : Rojo;
                    if (o.Motivo != null) { fila(lado + ": no hay orden, " + o.Motivo, normal, Gris); continue; }
                    fila(lado + " " + o.Contratos + " " + raiz + " · solo si " + (largo ? "aguanta " : "frena en ") + o.Nivel, normal, c);
                    fila("  Entrada " + Num(o.Entrada) + "  Stop " + Num(o.SL) + "  Objetivo " + Num(o.TP), normal, Context.TextColor);
                    fila("  Pierdes $" + o.Pierde.ToString("0") + " · ganas $" + o.Gana.ToString("0") + (o.Estorbo == null ? "" : " · antes está " + o.Estorbo), normal, Gris);
                }
            }
            string u = Compartido.UltimoAviso; if (u.Length > 0) fila("Última alarma: " + u, normal, Ambar);
            y += 6; foreach (string t in reglas.Split('|')) if (t.Trim().Length > 0) fila(t.Trim(), normal, Gris);
        }
    }
}
