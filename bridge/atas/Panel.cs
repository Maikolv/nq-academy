// Módulo personalizado de ATAS X: lo que los gráficos no dicen. No tiene acceso a cuentas ni a órdenes.
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Drawing;
using System.Globalization;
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
        static readonly object candado = new object(); static readonly Dictionary<string, List<Nivel>> niveles = new Dictionary<string, List<Nivel>>();
        public static volatile string UltimoAviso = "";
        public static void Poner(string raiz, List<Nivel> n) { if (raiz != null) lock (candado) niveles[raiz] = n; }
        public static List<Nivel> Leer(string raiz) { List<Nivel> n = null; if (raiz != null) lock (candado) niveles.TryGetValue(raiz, out n); return n ?? new List<Nivel>(); }
    }

    [PlatformModule("nqacademy.panel"), System.ComponentModel.DisplayName("NQA · Panel de sesión")]
    public class NqaPanel : PlatformModule
    {
        static readonly Color Ambar = Color.FromArgb(255, 158, 27), Verde = Color.FromArgb(38, 166, 154), Rojo = Color.FromArgb(239, 83, 80), Gris = Color.FromArgb(150, 150, 150);
        static readonly CultureInfo Es = new CultureInfo("es-MX");
        readonly RenderFont grande = new RenderFont("IBM Plex Mono", 15), normal = new RenderFont("IBM Plex Mono", 11);
        decimal precio; DateTime dato = DateTime.MinValue, pintado = DateTime.MinValue;
        string reglas = "Cada orden la confirmas tú", dias = "";

        [Display(Name = "Mis reglas (separadas por |)", Order = 10)] public string Reglas { get { return reglas; } set { reglas = value ?? ""; } }
        [Display(Name = "Días de precaución (p. ej. lunes, viernes)", Order = 20)] public string Dias { get { return dias; } set { dias = value ?? ""; } }

        protected override void OnInstrumentChanged() { precio = 0; dato = DateTime.MinValue; Redraw(); }
        protected override void OnSettingsChanged() { Redraw(); }
        protected override void OnNewTrades(IReadOnlyList<MarketDataArg> t) { if (t.Count > 0) { precio = t[t.Count - 1].Price; dato = DateTime.UtcNow; } }
        protected override void OnTimer() { if (DateTime.UtcNow - pintado > TimeSpan.FromSeconds(1)) { pintado = DateTime.UtcNow; Redraw(); } }

        static string Falta(TimeSpan t) { return t.TotalHours >= 24 ? (int)t.TotalDays + " d " + t.Hours + " h" : t.TotalHours >= 1 ? (int)t.TotalHours + " h " + t.Minutes + " min" : t.Minutes + " min " + t.Seconds + " s"; }
        static string Num(decimal d) { return d.ToString("0.00", CultureInfo.InvariantCulture); }

        protected override void OnRender(RenderContext g, Rectangle r)
        {
            g.FillRectangle(Color.Black, r); DateTime utc = DateTime.UtcNow; int x = 12, y = 10; string raiz = Context.Instrument == null ? null : Envio.Simbolo(Context.Instrument.Instrument);
            Action<string, RenderFont, Color> fila = (t, f, c) => { g.DrawString(t, f, c, x, y); y += g.MeasureString("Ág", f).Height + 5; };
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
                Nivel a = n.Where(v => v.Precio > precio).OrderBy(v => v.Precio).FirstOrDefault(), b = n.Where(v => v.Precio <= precio).OrderByDescending(v => v.Precio).FirstOrDefault();
                if (a != null) fila("Arriba  " + a.Nombre + " " + Num(a.Precio) + "  a " + Num(a.Precio - precio) + " pts", normal, Context.TextColor);
                if (b != null) fila("Abajo   " + b.Nombre + " " + Num(b.Precio) + "  a " + Num(precio - b.Precio) + " pts", normal, Context.TextColor);
            }
            string u = Compartido.UltimoAviso; if (u.Length > 0) fila("Última alarma: " + u, normal, Ambar);
            y += 6; foreach (string t in reglas.Split('|')) if (t.Trim().Length > 0) fila(t.Trim(), normal, Gris);
        }
    }
}
