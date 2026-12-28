// Ventanas pequeñas de ATAS X con las mismas cifras que el tablero de Telegram. Solo leen un archivo de este equipo; no conocen cuentas ni órdenes.
using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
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

    [PlatformModule("nqacademy.lectura"), System.ComponentModel.DisplayName("NQA · Lectura y presión")]
    public class NqaLectura : NqaVentana { protected override string[] Partes { get { return new[] { "LECTURA", "TODO JUNTO · sin validar", "PRESION", "COMPRADORES CONTRA VENDEDORES" }; } } }

    [PlatformModule("nqacademy.contexto"), System.ComponentModel.DisplayName("NQA · Noticias, mercado y opciones")]
    public class NqaContexto : NqaVentana { protected override string[] Partes { get { return new[] { "NOTICIAS", "NOTICIAS", "MERCADO", "MERCADO · con retraso", "OPCIONES", "CALLS Y PUTS DEL NASDAQ" }; } } }
}
