// Ventanas pequeñas de ATAS X con las mismas cifras que el tablero de Telegram. Solo leen un archivo de este equipo; no conocen cuentas ni órdenes.
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Drawing;
using System.IO;
using ATAS.Indicators;
using ATAS.Indicators.Modules;
using OFT.Rendering.Context;
using OFT.Rendering.Tools;

namespace NqAcademy
{
    public abstract class NqaVentana : PlatformModule
    {
        const string Archivo = @"C:\datos-locales\widgets.txt";
        static readonly Color Ambar = Color.FromArgb(255, 158, 27), Verde = Color.FromArgb(38, 166, 154), Rojo = Color.FromArgb(239, 83, 80), Gris = Color.FromArgb(150, 150, 150);
        readonly RenderFont titulo = new RenderFont("IBM Plex Mono", 10), normal = new RenderFont("IBM Plex Mono", 9), grande = new RenderFont("IBM Plex Mono", 12);
        string[] filas = new string[0]; DateTime leido = DateTime.MinValue, dato = DateTime.MinValue;
        protected abstract string[] Partes { get; } // pares: clave en el archivo y título

        protected override void OnTimer()
        {
            if (DateTime.UtcNow - leido < TimeSpan.FromSeconds(5)) return; leido = DateTime.UtcNow;
            try { string[] l = File.ReadAllLines(Archivo); long ms; if (l.Length > 1 && long.TryParse(l[0], out ms)) { filas = l; dato = new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc).AddMilliseconds(ms); } } catch (IOException) { } catch (UnauthorizedAccessException) { }
            Redraw();
        }
        protected override void OnRender(RenderContext g, Rectangle r)
        {
            g.FillRectangle(Color.Black, r); int x = 12, y = 8, ancho = Math.Max(60, r.Width - 24);
            Action<string, RenderFont, Color> fila = (t, f, c) =>
            {
                string resto = t; while (resto.Length > 0) { string s = resto; while (s.Length > 8 && g.MeasureString(s, f).Width > ancho) { int k = s.LastIndexOf(' '); s = s.Substring(0, k > 8 ? k : s.Length - 1); } g.DrawString(s, f, c, x, y); y += g.MeasureString("Ág", f).Height + 2; resto = resto.Substring(s.Length).TrimStart(); }
            };
            if (DateTime.UtcNow - dato > TimeSpan.FromMinutes(2)) { fila("Sin datos nuevos: fuera de sesión o avisos parados", normal, Rojo); return; }
            for (int i = 0; i < Partes.Length; i += 2)
            {
                fila(Partes[i + 1], titulo, Ambar); bool primera = true;
                foreach (string l in filas)
                {
                    string[] p = l.Split('|'); if (p.Length != 4 || p[0] != Partes[i]) continue; Color c = p[1] == "v" ? Verde : p[1] == "r" ? Rojo : p[1] == "a" ? Ambar : p[1] == "g" ? Gris : Color.White;
                    fila(p[3], primera && p[0] == "LECTURA" ? grande : normal, c); primera = false; int pc;
                    if (int.TryParse(p[2], out pc) && pc >= 0 && pc <= 100) { int v = ancho * pc / 100; g.FillRectangle(Verde, new Rectangle(x, y, v, 6)); g.FillRectangle(Rojo, new Rectangle(x + v, y, ancho - v, 6)); y += 11; }
                }
                y += 7;
            }
        }
    }

    // La cinta se lee del propio ATAS, sin pasar por el archivo: se renueva cada segundo.
    public abstract class NqaDeCinta : PlatformModule
    {
        protected static readonly Color Ambar = Color.FromArgb(255, 158, 27), Verde = Color.FromArgb(38, 166, 154), Rojo = Color.FromArgb(239, 83, 80), Gris = Color.FromArgb(150, 150, 150);
        protected readonly RenderFont Normal = new RenderFont("IBM Plex Mono", 9), Medio = new RenderFont("IBM Plex Mono", 12); protected readonly Cinta C = new Cinta(); DateTime pintado = DateTime.MinValue, dato = DateTime.MinValue; decimal minimo = 10;
        [Display(Name = "Contratos para llamarla grande", Order = 10)] public decimal Minimo { get { return minimo; } set { minimo = Math.Max(1, value); } }
        protected override void OnInstrumentChanged() { C.Vaciar(); dato = DateTime.MinValue; Redraw(); }
        protected override void OnNewTrades(IReadOnlyList<MarketDataArg> t) { DateTime ya = DateTime.UtcNow; if (t.Count > 0) dato = ya; foreach (MarketDataArg x in t) if (x.Direction == TradeDirection.Buy || x.Direction == TradeDirection.Sell) C.Poner(ya, x.Time, x.Price, x.Volume, x.Direction == TradeDirection.Buy, minimo); }
        protected override void OnTimer() { if (DateTime.UtcNow - pintado > TimeSpan.FromSeconds(1)) { pintado = DateTime.UtcNow; Redraw(); } }
        protected override void OnRender(RenderContext g, Rectangle r)
        {
            g.FillRectangle(Color.Black, r); int y = 8; Action<string, RenderFont, Color> fila = (t, f, c) => { if (y < r.Height - 14) g.DrawString(t, f, c, 12, y); y += g.MeasureString("Ág", f).Height + 2; };
            if (DateTime.UtcNow - dato > TimeSpan.FromMinutes(1)) fila("Sin operaciones: revisa la conexión", Normal, Rojo); Dibujar(g, r, fila, () => y, v => y = v);
        }
        protected void Barra(RenderContext g, Rectangle r, int y, decimal compra, decimal venta) { if (compra + venta <= 0) return; int w = Math.Max(40, r.Width - 24), v = (int)(w * compra / (compra + venta)); g.FillRectangle(Verde, new Rectangle(12, y, v, 6)); g.FillRectangle(Rojo, new Rectangle(12 + v, y, w - v, 6)); }
        protected abstract void Dibujar(RenderContext g, Rectangle r, Action<string, RenderFont, Color> fila, Func<int> leerY, Action<int> ponerY);
    }

    [PlatformModule("nqacademy.grandes"), System.ComponentModel.DisplayName("NQA · Big Trades")]
    public class NqaGrandes : NqaDeCinta
    {
        protected override void Dibujar(RenderContext g, Rectangle r, Action<string, RenderFont, Color> fila, Func<int> leerY, Action<int> ponerY)
        {
            List<Grande> l = C.Grandes(DateTime.UtcNow, 15); decimal b = 0, a = 0; foreach (Grande x in l) if (x.Compra) b += x.Tamano; else a += x.Tamano;
            fila("GRANDES · 15 min · " + Minimo.ToString("0") + "+ contratos", Normal, Ambar); if (l.Count == 0) { fila("Ninguna todavía", Normal, Gris); return; }
            fila(b >= 1.5m * a ? "Compran más los grandes" : a >= 1.5m * b ? "Venden más los grandes" : "Grandes parejos", Medio, b >= 1.5m * a ? Verde : a >= 1.5m * b ? Rojo : Gris); fila("Compra " + b.ToString("0") + " · venta " + a.ToString("0"), Normal, Color.White); Barra(g, r, leerY(), b, a); ponerY(leerY() + 12);
            foreach (Grande x in l) { if (leerY() > r.Height - 20) break; fila(x.Hora.AddHours(-6).ToString("HH:mm:ss") + "  " + (x.Compra ? "compra " : "venta  ") + x.Tamano.ToString("0") + "  en " + x.Precio.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture), x.Tamano >= 3 * Minimo ? Medio : Normal, x.Compra ? Verde : Rojo); }
        }
    }

    [PlatformModule("nqacademy.velocidad"), System.ComponentModel.DisplayName("NQA · Velocidad de la cinta")]
    public class NqaVelocidad : NqaDeCinta
    {
        protected override void Dibujar(RenderContext g, Rectangle r, Action<string, RenderFont, Color> fila, Func<int> leerY, Action<int> ponerY)
        {
            DateTime ya = DateTime.UtcNow; decimal v = C.Veces(ya); decimal[] h = C.Por(ya, 10); decimal n = h[0] + h[1]; string t = Cinta.Ritmo(v);
            fila("VELOCIDAD DE LA CINTA · 10 s", Normal, Ambar); fila(t, Medio, v >= 1.8m ? Ambar : v < 0 || v <= .4m ? Gris : Color.White); if (v >= 0) fila(v.ToString("0.0") + " veces lo normal de 5 min", Normal, Color.White); fila(n.ToString("0.0") + " contratos por segundo", Normal, Color.White); if (n <= 0) return;
            int c = (int)Math.Round(h[0] / n * 100); fila((c >= 60 ? "Empujan compradores" : c <= 40 ? "Empujan vendedores" : "Parejos") + " · " + c + "% compras", Normal, c >= 60 ? Verde : c <= 40 ? Rojo : Gris); Barra(g, r, leerY(), h[0], h[1]); ponerY(leerY() + 12);
            fila(v >= 1.8m ? "Acelera: espera a que se defina" : v >= 0 && v <= .4m ? "Casi sin movimiento: cuidado" : "", Normal, Gris);
        }
    }

    [PlatformModule("nqacademy.lectura"), System.ComponentModel.DisplayName("NQA · Lectura y presión")]
    public class NqaLectura : NqaVentana { protected override string[] Partes { get { return new[] { "LECTURA", "TODO JUNTO · sin validar", "PRESION", "COMPRADORES CONTRA VENDEDORES" }; } } }

    [PlatformModule("nqacademy.contexto"), System.ComponentModel.DisplayName("NQA · Noticias, mercado y opciones")]
    public class NqaContexto : NqaVentana { protected override string[] Partes { get { return new[] { "NOTICIAS", "NOTICIAS", "MERCADO", "MERCADO · con retraso", "OPCIONES", "CALLS Y PUTS DEL NASDAQ" }; } } }
}
